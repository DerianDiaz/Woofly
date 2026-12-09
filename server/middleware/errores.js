import { ZodError } from 'zod';

/**
 * Manejador centralizado de errores.
 * Formato obligatorio: { error: { codigo, mensaje } } sin trazas internas en producción.
 */
export function manejadorErrores(err, _req, res, _next) {
  if (err?.name === 'MulterError') {
    const limite = err.code === 'LIMIT_FILE_SIZE';
    return res.status(limite ? 413 : 400).json({
      error: {
        codigo: limite ? 'ARCHIVO_DEMASIADO_GRANDE' : 'ARCHIVO_INVALIDO',
        mensaje: limite
          ? 'El archivo supera el límite permitido: 5 MB por foto o 10 MB por PDF.'
          : 'La carga contiene demasiados archivos o un campo de archivo no permitido.',
      },
    });
  }

  if (err instanceof ZodError) {
    const detalle = err.issues?.[0] || err.errors?.[0];
    const campo = detalle?.path?.join('.') || 'entrada';
    return res.status(400).json({
      error: {
        codigo: 'VALIDACION',
        mensaje: `${campo}: ${detalle?.message || 'Datos de entrada inválidos'}`,
      },
    });
  }

  const statusCode = err.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';

  // Mantener el detalle de fallas internas en la terminal del servidor para
  // poder diagnosticar Firestore/Auth sin exponerlo en la respuesta HTTP.
  if (statusCode >= 500) {
    console.error('[Woofly API] Error interno', {
      method: _req.method,
      path: _req.originalUrl,
      name: err.name,
      code: err.code || err.codigo,
      message: err.message,
    });
  }

  const codigo = err.codigo || (statusCode >= 500 ? 'ERROR_INTERNO' : 'SOLICITUD_INVALIDA');
  const mensaje =
    err.isOperational || !isProd
      ? err.mensaje || err.message || 'Error en la solicitud'
      : 'Ocurrió un error interno en el servidor';

  return res.status(statusCode).json({
    error: {
      codigo,
      mensaje,
    },
  });
}
