import { z } from 'zod';

const fechaIsoSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha esperado: YYYY-MM-DD')
  .refine((val) => {
    const fecha = new Date(`${val}T00:00:00Z`);
    if (Number.isNaN(fecha.getTime())) return false;
    const hoy = new Date();
    const hace20Anios = new Date();
    hace20Anios.setFullYear(hoy.getFullYear() - 20);
    return fecha <= hoy && fecha >= hace20Anios;
  }, 'La fecha de nacimiento no puede ser futura ni mayor a 20 años (RN-08).');

const vacunaSchema = z
  .object({
    nombre: z.string().trim().min(2).max(60),
    fecha: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .strict();

export const saludSchema = z
  .object({
    vacunas: z.array(vacunaSchema).max(20).default([]),
    desparasitado: z.boolean(),
    ultima_revision: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .strict();

export const crearMascotaSchema = z
  .object({
    nombre: z.string().trim().min(2).max(40),
    raza_id: z.string().trim().min(2).max(60),
    sexo: z.enum(['macho', 'hembra']),
    fecha_nacimiento: fechaIsoSchema,
    descripcion: z.string().trim().max(500).default(''),
    premios: z.array(z.string().trim().min(1).max(100)).max(20).default([]),
    atributos_extra: z.record(z.string().max(100)).optional().default({}),
    salud: saludSchema,
  })
  .strict();

export const actualizarMascotaSchema = z
  .object({
    nombre: z.string().trim().min(2).max(40).optional(),
    raza_id: z.string().trim().min(2).max(60).optional(),
    sexo: z.enum(['macho', 'hembra']).optional(),
    fecha_nacimiento: fechaIsoSchema.optional(),
    descripcion: z.string().trim().max(500).optional(),
    premios: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
    atributos_extra: z.record(z.string().max(100)).optional(),
    salud: saludSchema.optional(),
  })
  .strict();

export const disponibilidadSchema = z
  .object({
    disponible_cruza: z.boolean(),
  })
  .strict();

export const registrarPedigriSchema = z
  .object({
    numero_registro: z
      .string()
      .trim()
      .min(4)
      .max(40)
      .regex(/^[A-Za-z0-9-]+$/, 'El número de registro solo admite letras, números y guiones (RN-13).'),
    entidad_emisora: z.string().trim().min(2).max(80),
    padre_registro: z.string().trim().max(40).optional().default(''),
    madre_registro: z.string().trim().max(40).optional().default(''),
  })
  .strict();

export const soloArchivosSchema = z.object({}).strict();

export const dictamenPedigriSchema = z
  .object({
    estado: z.enum(['verificado', 'rechazado']),
    motivo_rechazo: z.string().trim().max(400).optional().default(''),
  })
  .strict()
  .superRefine((data, ctx) => {
    // [RN-14] El rechazo exige motivo de al menos 10 caracteres
    if (data.estado === 'rechazado' && (!data.motivo_rechazo || data.motivo_rechazo.length < 10)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['motivo_rechazo'],
        message: 'Al rechazar un pedigrí debes indicar un motivo de al menos 10 caracteres (RN-14).',
      });
    }
  });
