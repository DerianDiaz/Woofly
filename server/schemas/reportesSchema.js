import { z } from 'zod';

const id = z.string().trim().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/);
const fechaCruza = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((fecha) => {
  const date = new Date(`${fecha}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === fecha;
}, 'Fecha de cruza invÃ¡lida');

export const crearReporteSchema = z.object({
  match_id: id,
  fecha_cruza: fechaCruza,
  lugar: z.string().trim().max(120).default(''),
}).strict();

export const confirmarReporteSchema = z.object({
  accion: z.enum(['confirmar', 'disputar']),
  motivo: z.string().trim().min(5).max(500).optional(),
}).strict().superRefine((value, context) => {
  if (value.accion === 'disputar' && !value.motivo) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['motivo'], message: 'Indica el motivo de la disputa' });
  }
  if (value.accion === 'confirmar' && value.motivo !== undefined) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['motivo'], message: 'No se acepta motivo al confirmar' });
  }
});

export const valorarReporteSchema = z.object({
  puntuacion: z.number().int().min(1).max(5),
  comentario: z.string().trim().max(300).default(''),
}).strict();

export const listarReportesQuerySchema = z.object({
  limit: z.string().regex(/^\d{1,2}$/).transform(Number).pipe(z.number().int().min(1).max(20)).default('20'),
  cursor: id.optional(),
}).strict();

export const reporteParamsSchema = z.object({ id }).strict();
