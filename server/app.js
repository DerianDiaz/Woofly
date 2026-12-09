import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { AppError } from './lib/errors.js';
import { getDb } from './lib/firebaseAdmin.js';
import { isDemoModeEnabled } from './lib/demoStore.js';
import { manejadorErrores } from './middleware/errores.js';
import usuariosRoutes from './routes/usuarios.js';
import mascotasRoutes from './routes/mascotas.js';
import adminRoutes from './routes/admin.js';
import demoRoutes from './routes/demo.js';
import explorarRoutes from './routes/explorar.js';
import matchesRoutes from './routes/matches.js';
import reportesRoutes from './routes/reportes.js';
import notificacionesRoutes from './routes/notificaciones.js';
import estadisticasRoutes from './routes/estadisticas.js';

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = (
  process.env.APP_ORIGIN || 'http://localhost:8888,http://localhost:5173'
)
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new AppError('CORS', 'Origen no permitido por política CORS', 403));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '100kb' }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  // Permite varias sesiones activas tras NAT mientras conserva un techo contra abuso.
  max: Number(process.env.API_RATE_LIMIT_MAX || 900),
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    error: {
      codigo: 'LIMITE_SOLICITUDES',
      mensaje: 'Demasiadas solicitudes. Intenta de nuevo más tarde.',
    },
  },
});

app.use('/api', limiter);

app.get('/api/health', (_req, res) => {
  return res.status(200).json({
    ok: true,
    servicio: 'woofly-api',
    estado: 'saludable',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/catalogos/razas', async (_req, res, next) => {
  try {
    const snap = await getDb()
      .collection('catalogo_razas')
      .where('activo', '==', true)
      .get();
    return res.status(200).json(snap.docs.map((d) => d.data()));
  } catch (err) {
    return next(err);
  }
});

app.use('/api/usuarios', usuariosRoutes);
app.use('/api/mascotas', mascotasRoutes);
app.use('/api/explorar', explorarRoutes);
app.use('/api/matches', matchesRoutes);
app.use('/api/reportes', reportesRoutes);
app.use('/api/notificaciones', notificacionesRoutes);
app.use('/api/estadisticas', estadisticasRoutes);
app.use('/api/admin', adminRoutes);

if (isDemoModeEnabled()) {
  app.use('/api/demo', demoRoutes);
}

app.use((_req, _res, next) => {
  next(new AppError('NO_ENCONTRADO', 'Ruta de API no encontrada', 404));
});

app.use(manejadorErrores);

export default app;
