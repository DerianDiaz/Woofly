import { Router } from 'express';
import { getDb } from '../lib/firebaseAdmin.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { validateBody } from '../middleware/validate.js';
import {
  emptyNotificacionBodySchema,
  notificacionIdSchema,
  notificacionesQuerySchema,
} from '../schemas/notificacionesSchema.js';
import { listarNotificaciones, marcarNotificacionLeida } from '../services/notificacionesService.js';

const router = Router();
router.use(requireAuth(), requireRole('usuario', 'admin'));

router.get('/', async (req, res, next) => {
  try {
    const { limit } = notificacionesQuerySchema.parse(req.query);
    const notificaciones = await listarNotificaciones(getDb(), req.user.uid, limit);
    return res.status(200).json(notificaciones);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/leida', validateBody(emptyNotificacionBodySchema), async (req, res, next) => {
  try {
    const { id } = notificacionIdSchema.parse({ id: req.params.id });
    const resultado = await marcarNotificacionLeida(getDb(), req.user.uid, id);
    return res.status(200).json(resultado);
  } catch (err) {
    return next(err);
  }
});

export default router;
