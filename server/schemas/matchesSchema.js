import { z } from 'zod';

const mascotaId = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/, 'Identificador de mascota inválido');

export const emptyMatchBodySchema = z.object({}).strict().default({});

export const crearSolicitudMatchSchema = z
  .object({
    miMascotaId: mascotaId,
    suMascotaId: mascotaId,
  })
  .strict();

export const listarMatchesQuerySchema = z
  .object({
    tipo: z.enum(['todas', 'recibidas', 'enviadas', 'confirmados']).default('todas'),
    limit: z
      .string()
      .regex(/^\d{1,2}$/)
      .transform(Number)
      .pipe(z.number().int().min(1).max(20))
      .default('20'),
    cursor: mascotaId.optional(),
  })
  .strict();

export const mensajesQuerySchema = z
  .object({
    limit: z
      .string()
      .regex(/^\d{1,3}$/)
      .transform(Number)
      .pipe(z.number().int().min(1).max(100))
      .default('50'),
  })
  .strict();

export const enviarMensajeSchema = z
  .object({
    texto: z.string().trim().min(1).max(1000),
  })
  .strict();

export const cancelarMatchSchema = z
  .object({
    motivo: z.string().trim().min(1).max(500),
  })
  .strict();

export const matchParamsSchema = z
  .object({
    id: mascotaId,
  })
  .strict();
