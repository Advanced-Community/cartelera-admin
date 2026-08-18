// ============================================================
// repositories/personal_turno.repository.js — Personal de Turno
// ============================================================
const { pool } = require('../config/db');

// Fecha local (YYYY-MM-DD) en vez de UTC para evitar desfase de turnos nocturnos
function localToday() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

class PersonalTurnoRepository {
  /**
   * Lista personal con nombres de turno y máquina.
   */
  async findAll({ empresa_id, fecha, maquina_id } = {}) {
    let sql = `
      SELECT 
        pt.id, pt.empresa_id, pt.maquina_id, pt.nombre, pt.cargo,
        pt.turno_id, pt.fecha, pt.activo, pt.created_at, pt.updated_at,
        tu.nombre as turno,
        m.nombre as maquina_nombre
      FROM personal_turno pt
      LEFT JOIN turnos tu ON pt.turno_id = tu.id
      LEFT JOIN maquinas m ON pt.maquina_id = m.id
      WHERE 1=1
    `;
    const params = [];
    if (empresa_id) {
      sql += ' AND pt.empresa_id = ?';
      params.push(empresa_id);
    }
    if (fecha) {
      sql += ' AND pt.fecha = ?';
      params.push(fecha);
    }
    if (maquina_id) {
      sql += ' AND pt.maquina_id = ?';
      params.push(maquina_id);
    }
    sql += ' ORDER BY pt.fecha DESC, pt.id DESC';
    const [rows] = await pool.execute(sql, params);
    return rows;
  }

  /**
   * Personal activo para la cartelera (público).
   */
  async findAllActive(empresa_id, fecha) {
    const targetFecha = fecha || localToday();
    const [rows] = await pool.execute(
      `SELECT 
         pt.id, pt.empresa_id, pt.maquina_id, pt.nombre, pt.cargo,
         pt.turno_id, pt.fecha, pt.activo,
         tu.nombre as turno,
         m.nombre as maquina_nombre
       FROM personal_turno pt
       LEFT JOIN turnos tu ON pt.turno_id = tu.id
       LEFT JOIN maquinas m ON pt.maquina_id = m.id
       WHERE pt.empresa_id = ? AND pt.fecha = ? AND pt.activo = 1
       ORDER BY pt.id ASC`,
      [empresa_id, targetFecha]
    );
    return rows;
  }

  async findById(id, empresa_id = null) {
    let sql = `
      SELECT 
        pt.id, pt.empresa_id, pt.maquina_id, pt.nombre, pt.cargo,
        pt.turno_id, pt.fecha, pt.activo,
        tu.nombre as turno,
        m.nombre as maquina_nombre
      FROM personal_turno pt
      LEFT JOIN turnos tu ON pt.turno_id = tu.id
      LEFT JOIN maquinas m ON pt.maquina_id = m.id
      WHERE pt.id = ?
    `;
    const params = [id];
    if (empresa_id) {
      sql += ' AND pt.empresa_id = ?';
      params.push(empresa_id);
    }
    const [rows] = await pool.execute(sql, params);
    return rows[0] || null;
  }

  /**
   * Lista los turnos disponibles.
   */
  async getTurnos() {
    const [rows] = await pool.execute('SELECT id, nombre FROM turnos ORDER BY id ASC');
    return rows;
  }

  async create(data) {
    const { empresa_id, maquina_id, nombre, cargo, turno_id, fecha, activo } = data;
    const [result] = await pool.execute(
      `INSERT INTO personal_turno 
       (empresa_id, maquina_id, nombre, cargo, turno_id, fecha, activo) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        empresa_id,
        maquina_id || null,
        (nombre || '').trim(),
        cargo || null,
        turno_id || null,
        fecha || localToday(),
        activo !== undefined ? (activo ? 1 : 0) : 1
      ]
    );
    return this.findById(result.insertId);
  }

  async update(id, data) {
    const current = await this.findById(id);
    if (!current) throw new Error('Registro de personal no encontrado');

    const [result] = await pool.execute(
      `UPDATE personal_turno 
       SET nombre = ?, cargo = ?, maquina_id = ?, turno_id = ?, fecha = ?, activo = ?
       WHERE id = ?`,
      [
        data.nombre !== undefined ? data.nombre : current.nombre,
        data.cargo !== undefined ? data.cargo : current.cargo,
        data.maquina_id !== undefined ? data.maquina_id : current.maquina_id,
        data.turno_id !== undefined ? data.turno_id : current.turno_id,
        data.fecha !== undefined ? data.fecha : current.fecha,
        data.activo !== undefined ? (data.activo ? 1 : 0) : current.activo,
        id
      ]
    );
    return this.findById(id);
  }

  async delete(id) {
    const [result] = await pool.execute('DELETE FROM personal_turno WHERE id = ?', [id]);
    return { affectedRows: result.affectedRows };
  }
}

module.exports = new PersonalTurnoRepository();
