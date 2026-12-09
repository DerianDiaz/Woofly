import { z } from 'zod';

export const cambiarEstadoUsuarioSchema = z
  .object({
    estado: z.enum(['activo', 'suspendido']),
    motivo: z.string().trim().min(10).max(300),
  })
  .strict();
