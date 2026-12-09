import { z } from 'zod';

export const emptyNotificacionBodySchema = z.object({}).strict().default({});

export const notificacionIdSchema = z.object({
  id: z.string().trim().min(1).max(128).regex(/^[A-Za-z0-9_-]+$/),
}).strict();

export const notificacionesQuerySchema = z.object({
  limit: z.string().regex(/^\d{1,2}$/).transform(Number).pipe(z.number().int().min(1).max(50)).default('30'),
}).strict();
