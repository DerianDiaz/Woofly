import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../lib/firebaseAdmin.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { obtenerEstadisticas } from '../services/estadisticasService.js';

const router = Router();
const emptyQuerySchema = z.object({}).strict();

router.get('/publicas', async (req, res, next) => {
  try {
    emptyQuerySchema.parse(req.query);
    const estadisticas = await obtenerEstadisticas(getDb(), { publicas: true });
    return res.status(200).json(estadisticas);
  } catch (err) {
    return next(err);
  }
});

router.get('/', requireAuth(), requireRole('admin'), async (req, res, next) => {
  try {
    emptyQuerySchema.parse(req.query);
    const estadisticas = await obtenerEstadisticas(getDb());
    return res.status(200).json(estadisticas);
  } catch (err) {
    return next(err);
  }
});

export default router;
