// ============================================================
// routes/personal_turno.routes.js — Personal de Turno (Admin)
// ============================================================
const express = require('express');
const router = express.Router();
const personalTurnoRepository = require('../repositories/personal_turno.repository');
const { getIO } = require('../socket');
const { verifyToken, authorize } = require('../middlewares/auth.middleware');
const { ROLES } = require('../utils/constants');

router.use(verifyToken);

// Obtener personal de turno de la empresa del usuario
router.get('/', async (req, res, next) => {
  try {
    const { fecha, maquina_id } = req.query;
    const empresa_id = Number(req.query.empresa_id) || Number(req.user?.empresa_id) || 2;
    const data = await personalTurnoRepository.findAll({ empresa_id, fecha, maquina_id });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// Obtener la lista de turnos disponibles
router.get('/turnos', async (req, res, next) => {
  try {
    const turnos = await personalTurnoRepository.getTurnos();
    res.json({ success: true, data: turnos });
  } catch (err) {
    next(err);
  }
});

// Crear nuevo registro de personal (admin, editor)
router.post('/', authorize(ROLES.ADMIN, ROLES.EDITOR), async (req, res, next) => {
  try {
    const newItem = await personalTurnoRepository.create({
      ...req.body,
      empresa_id: Number(req.body.empresa_id) || Number(req.user?.empresa_id) || 2
    });
    res.status(201).json({ success: true, data: newItem });

    try {
      getIO().emit('personal-turno-update', newItem);
    } catch (_) {}
  } catch (err) {
    next(err);
  }
});

// Actualizar registro (admin, editor)
router.put('/:id', authorize(ROLES.ADMIN, ROLES.EDITOR), async (req, res, next) => {
  try {
    const updated = await personalTurnoRepository.update(req.params.id, req.body);
    res.json({ success: true, data: updated });

    try {
      getIO().emit('personal-turno-update', updated);
    } catch (_) {}
  } catch (err) {
    next(err);
  }
});

// Eliminar registro (admin, editor)
router.delete('/:id', authorize(ROLES.ADMIN, ROLES.EDITOR), async (req, res, next) => {
  try {
    await personalTurnoRepository.delete(req.params.id);
    res.json({ success: true, message: 'Registro eliminado' });

    try {
      getIO().emit('personal-turno-update', { id: req.params.id, deleted: true });
    } catch (_) {}
  } catch (err) {
    next(err);
  }
});

module.exports = router;
