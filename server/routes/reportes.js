import { Router } from 'express';
import { getDb } from '../lib/firebaseAdmin.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { validateBody } from '../middleware/validate.js';
import {
  confirmarReporteSchema,
  crearReporteSchema,
  listarReportesQuerySchema,
  reporteParamsSchema,
  valorarReporteSchema,
} from '../schemas/reportesSchema.js';
import {
  crearReporteCruza,
  listarReportesCruza,
  obtenerReporteCruza,
  responderReporteCruza,
  valorarReporteCruza,
} from '../services/reportesService.js';

const router = Router();
router.use(requireAuth(), requireRole('usuario'));

router.post('/', validateBody(crearReporteSchema), async (req, res, next) => {
  try {
    const reporte = await crearReporteCruza(getDb(), req.user.uid, req.body);
    return res.status(201).json(reporte);
  } catch (err) {
    return next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const query = listarReportesQuerySchema.parse(req.query);
    const reportes = await listarReportesCruza(getDb(), req.user.uid, query);
    return res.status(200).json(reportes);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/confirmar', validateBody(confirmarReporteSchema), async (req, res, next) => {
  try {
    const { id } = reporteParamsSchema.parse({ id: req.params.id });
    const reporte = await responderReporteCruza(getDb(), req.user.uid, id, req.body);
    return res.status(200).json(reporte);
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/valoracion', validateBody(valorarReporteSchema), async (req, res, next) => {
  try {
    const { id } = reporteParamsSchema.parse({ id: req.params.id });
    const reporte = await valorarReporteCruza(getDb(), req.user.uid, id, req.body);
    return res.status(201).json(reporte);
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = reporteParamsSchema.parse({ id: req.params.id });
    const reporte = await obtenerReporteCruza(getDb(), req.user.uid, id);
    return res.status(200).json(reporte);
  } catch (err) {
    return next(err);
  }
});

export default router;
