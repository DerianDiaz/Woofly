import { z } from 'zod';

export const ubicacionSchema = z
  .object({
    ciudad: z.string().trim().min(2).max(80),
    estado: z.string().trim().min(2).max(80),
    pais: z.string().trim().min(2).max(10).default('MX'),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  })
  .strict();

export const crearPerfilSchema = z
  .object({
    nombre: z.string().trim().min(2).max(80),
    telefono: z
      .string()
      .trim()
      .regex(/^\d{10}$/, 'El teléfono debe tener exactamente 10 dígitos.'),
    perfil_criador: z.boolean().optional().default(false),
    ubicacion: ubicacionSchema,
  })
  .strict();

export const actualizarPerfilSchema = z
  .object({
    nombre: z.string().trim().min(2).max(80).optional(),
    telefono: z
      .string()
      .trim()
      .regex(/^\d{10}$/, 'El teléfono debe tener exactamente 10 dígitos.')
      .optional(),
    perfil_criador: z.boolean().optional(),
    ubicacion: ubicacionSchema.optional(),
  })
  .strict();
