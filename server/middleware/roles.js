import { AppError } from '../lib/errors.js';

export function requireRole(...rolesPermitidos) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('AUTH', 'Inicia sesión para continuar.', 401));
    }
    if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(req.user.rol)) {
      return next(new AppError('ROL', 'No tienes permiso para realizar esta acción.', 403));
    }
    return next();
  };
}
