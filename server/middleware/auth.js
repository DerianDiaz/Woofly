import { getAuth, getDb } from '../lib/firebaseAdmin.js';
import { AppError } from '../lib/errors.js';

export function extractBearerToken(header = '') {
  if (typeof header !== 'string' || header.length > 8192) return null;
  const match = /^Bearer\s+([A-Za-z0-9\-_.]+)$/.exec(header.trim());
  return match ? match[1] : null;
}

/**
 * Middleware de autenticación Firebase JWT + verificación de cuenta activa (RN-01, RN-04).
 */
export function requireAuth({ allowMissingProfile = false, allowUnverifiedEmail = false } = {}) {
  return async (req, _res, next) => {
    try {
      const token = extractBearerToken(req.headers.authorization);
      if (!token) {
        return next(new AppError('AUTH', 'Inicia sesión para continuar.', 401));
      }

      let decoded;
      try {
        decoded = await getAuth().verifyIdToken(token, true);
      } catch {
        return next(new AppError('AUTH', 'Sesión inválida o expirada.', 401));
      }

      if (!decoded?.uid) {
        return next(new AppError('AUTH', 'Token inválido.', 401));
      }

      // [RN-01] Se puede omitir solo en desarrollo local; producción siempre exige verificación.
      const requiereVerificacion =
        process.env.NODE_ENV === 'production' || process.env.REQUIRE_VERIFIED_EMAIL !== 'false';
      if (!allowUnverifiedEmail && requiereVerificacion && decoded.email_verified === false) {
        return next(
          new AppError('RN-01', 'Debes verificar tu correo electrónico antes de operar.', 403)
        );
      }

      const db = getDb();
      const userSnap = await db.collection('usuarios').doc(decoded.uid).get();
      const profile = userSnap.exists ? userSnap.data() : null;

      if (!profile && !allowMissingProfile) {
        return next(new AppError('PERFIL_REQUERIDO', 'Completa tu perfil antes de continuar.', 403));
      }

      // [RN-04] Cuenta suspendida no puede operar
      if (profile && profile.estado === 'suspendido') {
        return next(
          new AppError('RN-04', 'Tu cuenta se encuentra suspendida por moderación.', 403)
        );
      }

      req.user = {
        uid: decoded.uid,
        email: decoded.email || profile?.email || '',
        email_verified: decoded.email_verified !== false,
        rol: profile?.rol || decoded.rol || 'usuario',
        estado: profile?.estado || 'activo',
        profile,
      };

      return next();
    } catch (err) {
      return next(err);
    }
  };
}
