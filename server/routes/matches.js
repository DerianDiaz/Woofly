import { Router } from 'express';
import { getDb } from '../lib/firebaseAdmin.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { validateBody } from '../middleware/validate.js';
import {
  cancelarMatchSchema,
  crearSolicitudMatchSchema,
  emptyMatchBodySchema,
  enviarMensajeSchema,
  listarMatchesQuerySchema,
  matchParamsSchema,
  mensajesQuerySchema,
} from '../schemas/matchesSchema.js';
import {
  aceptarSolicitudMatch,
  cancelarMatch,
  crearSolicitudMatch,
  enviarMensajeMatch,
  listarMatches,
  listarMensajesMatch,
  obtenerMatch,
  rechazarSolicitudMatch,
} from '../services/matchesService.js';

const router = Router();
router.use(requireAuth(), requireRole('usuario'));

function obtenerId(req) {
  return matchParamsSchema.parse({ id: req.params.id }).id;
}

router.post('/', validateBody(crearSolicitudMatchSchema), async (req, res, next) => {
  try {
    const match = await crearSolicitudMatch(getDb(), req.user, req.body);
    return res.status(201).json(match);
  } catch (err) {
    return next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const filtros = listarMatchesQuerySchema.parse(req.query);
    const lista = await listarMatches(getDb(), req.user.uid, filtros);
    return res.status(200).json(lista);
  } catch (err) {
    return next(err);
  }
});

router.get('/:id/mensajes', async (req, res, next) => {
  try {
    const id = obtenerId(req);
    const { limit } = mensajesQuerySchema.parse(req.query);
    const mensajes = await listarMensajesMatch(getDb(), req.user.uid, id, limit);
    return res.status(200).json(mensajes);
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/mensajes', validateBody(enviarMensajeSchema), async (req, res, next) => {
  try {
    const mensaje = await enviarMensajeMatch(getDb(), req.user.uid, obtenerId(req), req.body.texto);
    return res.status(201).json(mensaje);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/aceptar', validateBody(emptyMatchBodySchema), async (req, res, next) => {
  try {
    const match = await aceptarSolicitudMatch(getDb(), req.user.uid, obtenerId(req));
    return res.status(200).json(match);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/rechazar', validateBody(emptyMatchBodySchema), async (req, res, next) => {
  try {
    const match = await rechazarSolicitudMatch(getDb(), req.user.uid, obtenerId(req));
    return res.status(200).json(match);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/cancelar', validateBody(cancelarMatchSchema), async (req, res, next) => {
  try {
    const match = await cancelarMatch(getDb(), req.user.uid, obtenerId(req), req.body.motivo);
    return res.status(200).json(match);
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const match = await obtenerMatch(getDb(), req.user.uid, obtenerId(req));
    return res.status(200).json(match);
  } catch (err) {
    return next(err);
  }
});

export default router;
