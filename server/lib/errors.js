/**
 * Error operacional controlado para respuestas estandarizadas { error: { codigo, mensaje } }.
 */
export class AppError extends Error {
  constructor(codigo, mensaje, statusCode = 400) {
    super(mensaje);
    this.codigo = codigo;
    this.mensaje = mensaje;
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}
