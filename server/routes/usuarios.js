import { Router } from 'express';
import { getAuth, getDb } from '../lib/firebaseAdmin.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { actualizarPerfilSchema, crearPerfilSchema } from '../schemas/usuariosSchema.js';
import {
  actualizarPerfilPropio,
  crearPerfilUsuario,
  obtenerPerfilPropio,
  obtenerPerfilPublico,
} from '../services/usuariosService.js';

const router = Router();

router.post(
  '/me',
  requireAuth({ allowMissingProfile: true, allowUnverifiedEmail: true }),
  validateBody(crearPerfilSchema),
  async (req, res, next) => {
    try {
      const perfil = await crearPerfilUsuario(getDb(), getAuth(), req.user, req.body);
      return res.status(201).json(perfil);
    } catch (err) {
      return next(err);
    }
  }
);

router.get(
  '/me',
  requireAuth({ allowMissingProfile: false, allowUnverifiedEmail: true }),
  async (req, res, next) => {
    try {
      const perfil = await obtenerPerfilPropio(getDb(), req.user.uid);
      return res.status(200).json(perfil);
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/me',
  requireAuth(),
  validateBody(actualizarPerfilSchema),
  async (req, res, next) => {
    try {
      const perfil = await actualizarPerfilPropio(getDb(), req.user.uid, req.body);
      return res.status(200).json(perfil);
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/:id/perfil-publico', requireAuth(), async (req, res, next) => {
  try {
    const perfil = await obtenerPerfilPublico(getDb(), req.params.id);
    return res.status(200).json(perfil);
  } catch (err) {
    return next(err);
  }
});

export default router;
