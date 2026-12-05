import { Router } from 'express';
import { getDemoDb, uploadedBuffers } from '../lib/demoStore.js';
import { AppError } from '../lib/errors.js';
import { crearPerfilSchema } from '../schemas/usuariosSchema.js';
import { crearPerfilUsuario } from '../services/usuariosService.js';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) {
      throw new AppError('VALIDACION', 'Ingresa un correo para entrar en modo demo.', 400);
    }

    const db = getDemoDb();
    const snap = await db.collection('usuarios').where('email', '==', email).get();

    if (!snap.empty) {
      const user = snap.docs[0].data();
      return res.status(200).json({
        token: `demo-token.${user.uid}`,
        user,
      });
    }

    if (req.body?.perfil) {
      const parsed = crearPerfilSchema.parse(req.body.perfil);
      const uid = `demo_${Date.now()}`;
      const user = await crearPerfilUsuario(db, null, { uid, email }, parsed);
      return res.status(201).json({
        token: `demo-token.${uid}`,
        user,
      });
    }

    throw new AppError(
      'NO_ENCONTRADO',
      'Correo no encontrado en demo. Usa un acceso rápido o regístrate.',
      404
    );
  } catch (err) {
    return next(err);
  }
});

router.get('/uploads/:id', (req, res, next) => {
  const item = uploadedBuffers.get(req.params.id);
  if (!item) {
    return next(new AppError('NO_ENCONTRADO', 'Archivo demo no encontrado.', 404));
  }
  res.setHeader('Content-Type', item.contentType);
  return res.status(200).send(item.buffer);
});


export default router;
