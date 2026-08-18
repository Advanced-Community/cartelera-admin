// ============================================================
// services/morrocel_excel.parser.js
// Parser del Excel de MORROCEL: "KPI MACROS PROD. MCL (004)"
// Lee las hojas LAMINACION y CORTE (una fila = un trabajo)
// y extrae: trabajo, paradas por motivo, velocidad, desperdicio,
// tiempos, metas de parada por proceso.
// ============================================================
const XLSX = require('xlsx');

// Mapeo código de máquina → id en BD morrocel
const CODIGO_MAQUINA = {
  LF: 1, LP: 1,   // LAMINEX
  VP: 2, VF: 2,   // VARICOTER
  CF: 3, CP: 3,   // COMEXI
  KF: 4, KP: 4,   // KAMPF
  TF: 5, TP: 5,   // TITAN
};

const MAQUINA_NOMBRE = { 1: 'LAMINEX', 2: 'VARICOTER', 3: 'COMEXI', 4: 'KAMPF', 5: 'TITAN' };

function procesoDeMaquina(maquinaId) {
  return maquinaId === 1 || maquinaId === 2 ? 'LAMINACION' : 'CORTE';
}

// Columnas de la hoja LAMINACION
const LAM = {
  PEDIDO: 0, CODIGO_MAQ: 1, CODIGO_PRODUCTO: 2, FECHA: 3, OP: 5,
  COMPANIA: 6, CLIENTE: 7, PRODUCTO: 8,
  PARADAS: [9, 25],               // columnas 9..24 (16 motivos)
  TOTAL_PARADAS: 25, TIEMPO_EFECTIVO: 26, TOTAL_TIEMPO: 27,
  M_IMPRESO: 29, KG_IMPRESO: 33,
  M_PT: 55, KG_PT: 59,
  VEL_TEORICA: 60, VEL_REAL: 61,
  DESP_ML: 70, OBSERVACIONES: 69, ESTRUCTURA: 74, EFECTIVIDAD: 76,
};

// Columnas de la hoja CORTE
const COR = {
  PEDIDO: 0, CODIGO_MAQ: 1, CODIGO_PRODUCTO: 2, FECHA: 3, OP: 5,
  COMPANIA: 6, CLIENTE: 7, PRODUCTO: 8,
  PARADAS: [9, 26],               // columnas 9..25 (17 motivos)
  TOTAL_PARADAS: 26, TIEMPO_EFECTIVO: 27, TOTAL_TIEMPO: 28,
  M_SALIDA: 32, KG_SALIDA: 35,
  VEL_TEORICA: 36, VEL_REAL: 37,
  DESP_KG: 42, DESP_ML: 46, OBSERVACIONES: 45, ESTRUCTURA: 48,
};

// Normalización de nombres de motivo en la hoja de metas LAMINACION
const LAM_META_NAME_MAP = {
  ELECTRICA: 'FALLAS ELECTRICA',
  PERSONAL: 'FALTA DE PERSONAL',
  INSUMOS: 'FALTA DE INSUMOS',
  HUMANOS: 'RECURSOS HUMANOS',
};

// Normalización de nombres en la hoja Hoja1 (metas CORTE)
const CORTE_META_NAME_MAP = {
  'FALLAS ELECTRICA': 'FALLA ELECTRICA',
};

// Motivos canónicos por proceso (columnas de parada de cada hoja)
const MOTIVOS_LAMINACION = new Set([
  'PREPARACION', 'PRODUCCION', 'IMPRESIÓN', 'ADHESIVO', 'LOGISTICA',
  'MANTENIMIENTO', 'CAMBIOS MANUALES', 'CALIDAD', 'PRUEBAS', 'PLANIFCACION',
  'PROVEEDOR', 'FALLAS ELECTRICA', 'LIMPIEZA', 'FALTA DE INSUMOS',
  'FALTA DE PERSONAL', 'RECURSOS HUMANOS',
]);

const MOTIVOS_CORTE = new Set([
  'PREPARACION', 'PRODUCCION', 'IMPRESIÓN', 'ADHESIVO', 'LAMINACION',
  'LOGISTICA', 'FALLA DEL SISTEMA BANDA', 'CALIDAD', 'PRUEBAS', 'PLANIFCACION',
  'FALLA ELECTRICA', 'MANTENIMIENTO', 'PROVEEDOR', 'FALTA DE INSUMOS',
  'LIMPIEZA', 'FALTA DE PERSONAL', 'RECURSOS HUMANOS',
]);

function excelSerialToDate(serial) {
  if (serial === null || serial === undefined || isNaN(Number(serial))) return null;
  const utcDays = Math.floor(Number(serial) - 25569);
  const date = new Date(utcDays * 86400 * 1000);
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function num(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(String(v).replace(/[^0-9.\-]/g, ''));
  return isNaN(n) ? null : n;
}

class MorrocelExcelParser {
  readWorkbook(buffer) {
    const wb = XLSX.read(buffer, {
      type: 'buffer',
      cellDates: false,
      cellNF: false,
      cellText: false,
    });

    const findSheet = (name) => wb.SheetNames.find((n) => n.trim().toUpperCase() === name);

    const laminacion = findSheet('LAMINACION');
    const corte = findSheet('CORTE');
    if (!laminacion || !corte) {
      throw new Error('El Excel debe contener las hojas "LAMINACION" y "CORTE".');
    }

    return {
      laminacion: XLSX.utils.sheet_to_json(wb.Sheets[laminacion], { header: 1, raw: true, defval: null }),
      corte: XLSX.utils.sheet_to_json(wb.Sheets[corte], { header: 1, raw: true, defval: null }),
      metasLam: XLSX.utils.sheet_to_json(wb.Sheets['EVENTOS PARADA LAMINACION'] || wb.Sheets[laminacion], { header: 1, raw: true, defval: null }),
      metasCorte: XLSX.utils.sheet_to_json(wb.Sheets['Hoja1'] || wb.Sheets[corte], { header: 1, raw: true, defval: null }),
    };
  }

  _parseSheet(rows, cols) {
    const header = rows[0] || [];
    const trabajos = [];
    const errores = [];

    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      if (!row || !row.length) continue;

      const fecha = excelSerialToDate(row[cols.FECHA]);
      const pedido = row[cols.PEDIDO] !== null && row[cols.PEDIDO] !== undefined ? String(row[cols.PEDIDO]).trim() : null;
      const codigoMaq = row[cols.CODIGO_MAQ] !== null && row[cols.CODIGO_MAQ] !== undefined ? String(row[cols.CODIGO_MAQ]).trim().toUpperCase() : null;

      // Fila vacía: sin fecha ni pedido
      if (!fecha && !pedido && !codigoMaq) continue;

      if (!fecha) {
        errores.push({ fila: r + 1, razon: 'Fecha inválida' });
        continue;
      }

      const maquina_id = codigoMaq ? CODIGO_MAQUINA[codigoMaq] : null;
      if (!maquina_id) {
        errores.push({ fila: r + 1, razon: `Código de máquina inválido: ${codigoMaq || '(vacío)'}` });
        continue;
      }

      // Paradas por motivo (desde las columnas de header)
      const paradas = [];
      for (let c = cols.PARADAS[0]; c < cols.PARADAS[1]; c++) {
        const motivo = header[c] !== null && header[c] !== undefined ? String(header[c]).trim().toUpperCase() : null;
        if (!motivo) continue;
        const horas = num(row[c]);
        if (horas && horas > 0) paradas.push({ motivo, horas });
      }

      trabajos.push({
        maquina_id,
        maquina_nombre: MAQUINA_NOMBRE[maquina_id],
        proceso: procesoDeMaquina(maquina_id),
        fecha,
        pedido,
        codigo_producto: row[cols.CODIGO_PRODUCTO] != null ? String(row[cols.CODIGO_PRODUCTO]).trim() : null,
        op: row[cols.OP] != null ? String(row[cols.OP]).trim() : null,
        compania: row[cols.COMPANIA] != null ? String(row[cols.COMPANIA]).trim() : null,
        cliente: row[cols.CLIENTE] != null ? String(row[cols.CLIENTE]).trim() : null,
        producto: row[cols.PRODUCTO] != null ? String(row[cols.PRODUCTO]).trim() : null,
        metros_producidos: num(row[cols.M_IMPRESO] ?? row[cols.M_SALIDA]) || num(row[cols.M_PT]),
        kg_producidos: num(row[cols.KG_IMPRESO] ?? row[cols.KG_SALIDA]) || num(row[cols.KG_PT]),
        total_paradas_h: num(row[cols.TOTAL_PARADAS]),
        tiempo_efectivo_h: num(row[cols.TIEMPO_EFECTIVO]),
        total_tiempo_h: num(row[cols.TOTAL_TIEMPO]),
        velocidad_teorica: num(row[cols.VEL_TEORICA]),
        velocidad_real: num(row[cols.VEL_REAL]),
        desperdicio_kg: cols.DESP_KG !== undefined ? num(row[cols.DESP_KG]) : null,
        desperdicio_ml: num(row[cols.DESP_ML]),
        efectividad_pct: cols.EFECTIVIDAD !== undefined ? num(row[cols.EFECTIVIDAD]) : null,
        estructura: row[cols.ESTRUCTURA] != null ? String(row[cols.ESTRUCTURA]).trim() : null,
        observaciones: row[cols.OBSERVACIONES] != null ? String(row[cols.OBSERVACIONES]).trim() : null,
        paradas,
      });
    }

    return { trabajos, errores };
  }

  _parseMetasLam(rows) {
    const metas = {};
    if (!rows || rows.length < 3) return metas;
    for (let r = 2; r < rows.length; r++) {
      const row = rows[r] || [];
      const raw = row[5];
      const horas = num(row[6]);
      if (!raw || horas === null) continue;
      const name = String(raw).trim().toUpperCase();
      const canonical = LAM_META_NAME_MAP[name] || name;
      if (MOTIVOS_LAMINACION.has(canonical)) metas[canonical] = horas;
    }
    return metas;
  }

  _parseMetasCorte(rows) {
    const metas = {};
    if (!rows) return metas;
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r] || [];
      const raw = row[0];
      const metaMin = num(row[1]);
      if (!raw || metaMin === null) continue;
      const name = String(raw).trim().toUpperCase();
      const canonical = CORTE_META_NAME_MAP[name] || name;
      if (MOTIVOS_CORTE.has(canonical) && metas[canonical] === undefined) metas[canonical] = metaMin / 60;
    }
    return metas;
  }

  parse(buffer) {
    const { laminacion, corte, metasLam, metasCorte } = this.readWorkbook(buffer);

    const lam = this._parseSheet(laminacion, LAM);
    const cor = this._parseSheet(corte, COR);

    return {
      trabajos: [...lam.trabajos, ...cor.trabajos],
      errores: [...lam.errores, ...cor.errores],
      conteo: { laminacion: lam.trabajos.length, corte: cor.trabajos.length },
      metas: {
        LAMINACION: this._parseMetasLam(metasLam),
        CORTE: this._parseMetasCorte(metasCorte),
      },
    };
  }
}

module.exports = MorrocelExcelParser;
