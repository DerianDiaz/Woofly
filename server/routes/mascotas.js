import { Router } from 'express';
import multer from 'multer';
import { getDb } from '../lib/firebaseAdmin.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/roles.js';
import { validateBody } from '../middleware/validate.js';
import {
  actualizarMascotaSchema,
  crearMascotaSchema,
  disponibilidadSchema,
  registrarPedigriSchema,
  soloArchivosSchema,
} from '../schemas/mascotasSchema.js';
import {
  archivarMascota,
  cambiarDisponibilidad,
  crearMascota,
  editarMascota,
  listarMisMascotas,
  obtenerDetalleMascota,
  obtenerUrlPedigri,
  registrarFotos,
  registrarPedigri,
} from '../services/mascotasService.js';

const router = Router();
const uploadFotos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
});
const uploadPedigri = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
});

router.get('/mias', requireAuth(), requireRole('usuario', 'admin'), async (req, res, next) => {
  try {
    const lista = await listarMisMascotas(getDb(), req.user.uid);
    return res.status(200).json(lista);
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/',
  requireAuth(),
  requireRole('usuario'),
  validateBody(crearMascotaSchema),
  async (req, res, next) => {
    try {
      const mascota = await crearMascota(getDb(), req.user, req.body);
      return res.status(201).json(mascota);
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/:id', requireAuth(), async (req, res, next) => {
  try {
    const detalle = await obtenerDetalleMascota(getDb(), req.user, req.params.id);
    return res.status(200).json(detalle);
  } catch (err) {
    return next(err);
  }
});

router.patch(
  '/:id',
  requireAuth(),
  requireRole('usuario', 'admin'),
  validateBody(actualizarMascotaSchema),
  async (req, res, next) => {
    try {
      const mascota = await editarMascota(getDb(), req.user, req.params.id, req.body);
      return res.status(200).json(mascota);
    } catch (err) {
      return next(err);
    }
  }
);

router.patch(
  '/:id/disponibilidad',
  requireAuth(),
  requireRole('usuario', 'admin'),
  validateBody(disponibilidadSchema),
  async (req, res, next) => {
    try {
      const mascota = await cambiarDisponibilidad(
        getDb(),
        req.user,
        req.params.id,
        req.body.disponible_cruza
      );
      return res.status(200).json(mascota);
    } catch (err) {
      return next(err);
    }
  }
);

router.delete('/:id', requireAuth(), requireRole('usuario', 'admin'), async (req, res, next) => {
  try {
    const resBaja = await archivarMascota(getDb(), req.user, req.params.id);
    return res.status(200).json(resBaja);
  } catch (err) {
    return next(err);
  }
});

router.post(
  '/:id/fotos',
  requireAuth(),
  requireRole('usuario', 'admin'),
  uploadFotos.array('fotos', 6),
  validateBody(soloArchivosSchema),
  async (req, res, next) => {
    try {
      const mascota = await registrarFotos(getDb(), req.user, req.params.id, req.files);
      return res.status(200).json(mascota);
    } catch (err) {
      return next(err);
    }
  }
);

router.post(
  '/:id/pedigri',
  requireAuth(),
  requireRole('usuario', 'admin'),
  uploadPedigri.single('archivo'),
  validateBody(registrarPedigriSchema),
  async (req, res, next) => {
    try {
      const mascota = await registrarPedigri(
        getDb(),
        req.user,
        req.params.id,
        req.body,
        req.file
      );
      return res.status(200).json(mascota);
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/:id/pedigri/url', requireAuth(), async (req, res, next) => {
  try {
    const data = await obtenerUrlPedigri(getDb(), req.user, req.params.id);
    return res.status(200).json(data);
  } catch (err) {
    return next(err);
  }
});

export default router;
