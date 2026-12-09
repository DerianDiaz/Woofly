import { Router } from 'express';
import { getDb } from '../lib/firebaseAdmin.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { validateBody } from '../middleware/validate.js';
import { cambiarEstadoUsuarioSchema } from '../schemas/adminSchema.js';
import { dictamenPedigriSchema } from '../schemas/mascotasSchema.js';
import {
  actualizarEstadoUsuarioAdmin,
  dictaminarPedigri,
  listarAuditoriaAdmin,
  listarUsuariosAdmin,
  listarVerificacionesPendientes,
} from '../services/adminService.js';

const router = Router();

router.get('/usuarios', requireAuth(), requireRole('admin'), async (_req, res, next) => {
  try {
    const lista = await listarUsuariosAdmin(getDb());
    return res.status(200).json(lista);
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/usuarios/:uid/estado',
  requireAuth(),
  requireRole('admin'),
  validateBody(cambiarEstadoUsuarioSchema),
  async (req, res, next) => {
    try {
      const resultado = await actualizarEstadoUsuarioAdmin(
        getDb(),
        req.user,
        req.params.uid,
        req.body
      );
      return res.status(200).json(resultado);
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/auditoria', requireAuth(), requireRole('admin'), async (_req, res, next) => {
  try {
    const lista = await listarAuditoriaAdmin(getDb());
    return res.status(200).json(lista);
  } catch (err) {
    return next(err);
  }
});

router.get(
  '/verificaciones',
  requireAuth(),
  requireRole('admin'),
  async (_req, res, next) => {
    try {
      const lista = await listarVerificacionesPendientes(getDb());
      return res.status(200).json(lista);
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/verificaciones/:mascotaId',
  requireAuth(),
  requireRole('admin'),
  validateBody(dictamenPedigriSchema),
  async (req, res, next) => {
    try {
      const mascota = await dictaminarPedigri(
        getDb(),
        req.user,
        req.params.mascotaId,
        req.body
      );
      return res.status(200).json(mascota);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
