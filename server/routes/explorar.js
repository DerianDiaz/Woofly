import { Router } from 'express';
import { getDb } from '../lib/firebaseAdmin.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { explorarQuerySchema } from '../schemas/explorarSchema.js';
import { listarCandidatosExplorar } from '../services/explorarService.js';

const router = Router();

router.get(
  '/',
  requireAuth(),
  requireRole('usuario', 'admin'),
  async (req, res, next) => {
    try {
      const filtros = explorarQuerySchema.parse(req.query);
      const mascotas = await listarCandidatosExplorar(getDb(), req.user.uid, filtros);
      return res.status(200).json(mascotas);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
