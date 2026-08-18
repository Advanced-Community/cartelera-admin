// ============================================================
// services/morrocel_excel.service.js
// Importación/verificación del Excel de MORROCEL
// ============================================================
const MorrocelExcelParser = require('./morrocel_excel.parser');
const morrocelTrabajosRepository = require('../repositories/morrocel_trabajos.repository');

class MorrocelExcelService {
  async verifyExcel(buffer) {
    const parser = new MorrocelExcelParser();
    const parsed = parser.parse(buffer);

    const preview = parsed.trabajos.slice(0, 30).map((t) => ({
      fecha: t.fecha,
      maquina: t.maquina_nombre,
      proceso: t.proceso,
      pedido: t.pedido,
      op: t.op,
      producto: t.producto,
      cliente: t.cliente,
      metros: t.metros_producidos,
      kg: t.kg_producidos,
      vel_real: t.velocidad_real,
      paradas: t.paradas.length,
    }));

    return {
      total: parsed.trabajos.length,
      conteo: parsed.conteo,
      errores: parsed.errores.slice(0, 50),
      preview,
      metas: parsed.metas,
      por_maquina: this._countByMaquina(parsed.trabajos),
    };
  }

  _countByMaquina(trabajos) {
    const acc = {};
    for (const t of trabajos) {
      acc[t.maquina_nombre] = (acc[t.maquina_nombre] || 0) + 1;
    }
    return acc;
  }

  async importExcel(buffer) {
    const parser = new MorrocelExcelParser();
    const parsed = parser.parse(buffer);

    if (parsed.trabajos.length === 0) {
      throw new Error('El Excel no contiene trabajos válidos para importar.');
    }

    const connection = await morrocelTrabajosRepository._getConnection();
    const resumenesRecompute = new Set();
    let insertados = 0;
    let actualizados = 0;

    try {
      await connection.beginTransaction();

      for (const t of parsed.trabajos) {
        const existente = await morrocelTrabajosRepository.existsByUnique(
          t.maquina_id, t.fecha, t.pedido, t.op, connection
        );

        if (existente) {
          await morrocelTrabajosRepository.updateTrabajo(existente, t, connection);
          await morrocelTrabajosRepository.replaceParadas(existente, t.paradas, connection);
          actualizados++;
        } else {
          const id = await morrocelTrabajosRepository.createTrabajo(t, connection);
          await morrocelTrabajosRepository.replaceParadas(id, t.paradas, connection);
          insertados++;
        }

        resumenesRecompute.add(`${t.maquina_id}|${t.fecha.slice(0, 7)}`);
      }

      // Metas de parada por proceso
      await morrocelTrabajosRepository.upsertMetas('LAMINACION', parsed.metas.LAMINACION, connection);
      await morrocelTrabajosRepository.upsertMetas('CORTE', parsed.metas.CORTE, connection);

      // Recalcular resumen mensual de las máquinas/meses afectados
      const resumen = [];
      for (const key of resumenesRecompute) {
        const [maquinaId, mes] = key.split('|');
        resumen.push(await morrocelTrabajosRepository.recomputeResumen(Number(maquinaId), mes, connection));
      }

      await connection.commit();

      return {
        total: parsed.trabajos.length,
        insertados,
        actualizados,
        errores: parsed.errores.slice(0, 50),
        conteo: parsed.conteo,
        por_maquina: this._countByMaquina(parsed.trabajos),
        resumen,
      };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }
}

module.exports = new MorrocelExcelService();
