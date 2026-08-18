// ============================================================
// controllers/catalogos.controller.js
// ============================================================
const { pool } = require('../config/db');
const { HTTP_STATUS } = require('../utils/constants');

class CatalogosController {
  async getProductionCatalogs(req, res, next) {
    try {
      const empresa_id = Number(req.user?.empresa_id) || 2;

      let machines = [];
      let clients = [];

      if (empresa_id === 1) {
        // MORROCEL: catálogo de máquinas en la base dedicada `morrocel`
        const { morrocelPool } = require('../config/db_morrocel');
        const [m] = await morrocelPool.execute('SELECT id, nombre as name FROM maquinas ORDER BY id ASC');
        machines = m;
      } else {
        const [m] = await pool.execute(
          'SELECT id, nombre as name FROM maquinas WHERE empresa_id = ? ORDER BY nombre ASC',
          [empresa_id]
        );
        machines = m;

        const [c] = await pool.execute(
          'SELECT id, nombre as name FROM clientes WHERE empresa_id = ? ORDER BY nombre ASC',
          [empresa_id]
        );
        clients = c;
      }

      const [reasons] = await pool.execute(
        'SELECT id, nombre as name, tipo FROM motivos_parada ORDER BY nombre ASC'
      );

      res.status(HTTP_STATUS.OK).json({
        success: true,
        data: {
          machines,
          clients,
          reasons
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new CatalogosController();
