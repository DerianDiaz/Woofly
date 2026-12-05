import { z } from 'zod';

export const explorarQuerySchema = z
  .object({
    raza_id: z.string().trim().min(2).max(60).optional(),
    limit: z
      .string()
      .regex(/^\d{1,3}$/)
      .transform(Number)
      .pipe(z.number().int().min(1).max(60))
      .default('30'),
  })
  .strict();
