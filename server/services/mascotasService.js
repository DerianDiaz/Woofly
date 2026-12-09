import { AppError } from '../lib/errors.js';
import { incrementarEstadisticas, slugCiudadEstadistica } from '../lib/estadisticas.js';
import { generarUrlFirmada, obtenerMimeArchivo, subirArchivoPrivado } from '../lib/supabaseStorage.js';
import { randomUUID } from 'node:crypto';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

function normalizarTexto(txt = '') {
  return String(txt)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export function normalizarNumeroPedigri(numero = '') {
  return String(numero).trim().replace(/\s+/g, '').toUpperCase();
}

export function calcularEdadMeses(fechaNacimiento) {
  const birth = new Date(`${fechaNacimiento}T00:00:00Z`);
  if (Number.isNaN(birth.getTime())) return 0;
  const now = new Date();
  let meses = (now.getUTCFullYear() - birth.getUTCFullYear()) * 12 + (now.getUTCMonth() - birth.getUTCMonth());
  if (now.getUTCDate() < birth.getUTCDate()) meses -= 1;
  return Math.max(0, meses);
}

function dentroDeUltimos12Meses(fechaStr) {
  if (!fechaStr) return false;
  const fecha = new Date(`${fechaStr}T00:00:00Z`);
  if (Number.isNaN(fecha.getTime())) return false;
  const hace12Meses = new Date();
  hace12Meses.setUTCFullYear(hace12Meses.getUTCFullYear() - 1);
  return fecha >= hace12Meses && fecha <= new Date();
}

export async function obtenerConfigReglas(db) {
  const snap = await db.collection('configuracion').doc('reglas').get();
  return snap.exists
    ? snap.data()
    : {
        edad_min_meses: 18,
        edad_max_hembra_meses: 96,
        edad_max_macho_meses: 120,
        max_mascotas_usuario: 10,
      };
}

export function validarEdadReproductiva(fechaNacimiento, sexo, reglas = {}) {
  // [RN-10] Edad reproductiva: >= 18 meses; <= 96 meses hembra, <= 120 meses macho
  const minMeses = reglas.edad_min_meses ?? 18;
  const maxMeses =
    sexo === 'hembra'
      ? reglas.edad_max_hembra_meses ?? 96
      : reglas.edad_max_macho_meses ?? 120;
  const edad = calcularEdadMeses(fechaNacimiento);

  if (edad < minMeses || edad > maxMeses) {
    throw new AppError(
      'RN-10',
      `La edad (${edad} meses) debe estar entre ${minMeses} y ${maxMeses} meses para ${sexo}.`,
      422
    );
  }
  return edad;
}

export function validarSaludMinima(salud) {
  // [RN-11] Rabia < 12 meses, desparasitado === true y ultima_revision < 12 meses
  if (!salud || salud.desparasitado !== true) {
    throw new AppError('RN-11', 'La mascota debe estar desparasitada.', 422);
  }
  if (!dentroDeUltimos12Meses(salud.ultima_revision)) {
    throw new AppError(
      'RN-11',
      'La última revisión veterinaria debe tener menos de 12 meses.',
      422
    );
  }
  const tieneRabiaVigente = (salud.vacunas || []).some(
    (v) => normalizarTexto(v.nombre).includes('rabia') && dentroDeUltimos12Meses(v.fecha)
  );
  if (!tieneRabiaVigente) {
    throw new AppError(
      'RN-11',
      'Debe contar con vacuna antirrábica aplicada hace menos de 12 meses.',
      422
    );
  }
}

function verificarMagicBytes(buffer, mimetype) {
  if (!buffer || buffer.length < 4) return false;
  if (mimetype === 'application/pdf') return buffer.slice(0, 4).toString('ascii') === '%PDF';
  if (mimetype === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mimetype === 'image/jpeg' || mimetype === 'image/jpg') {
    if (
      buffer.length < 128 ||
      buffer[0] !== 0xff || buffer[1] !== 0xd8 ||
      buffer[buffer.length - 2] !== 0xff || buffer[buffer.length - 1] !== 0xd9
    ) return false;
    let offset = 2;
    let tieneFrame = false;
    let tieneScan = false;
    const marcadoresFrame = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
    while (offset < buffer.length - 2) {
      if (buffer[offset] !== 0xff) return false;
      while (buffer[offset] === 0xff) offset += 1;
      const marcador = buffer[offset++];
      if (marcador === 0xda) {
        tieneScan = true;
        break;
      }
      if (marcador === 0xd8 || marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd7)) continue;
      if (offset + 2 > buffer.length) return false;
      const largo = buffer.readUInt16BE(offset);
      if (largo < 2 || offset + largo > buffer.length) return false;
      if (marcadoresFrame.has(marcador) && largo >= 8) tieneFrame = true;
      offset += largo;
    }
    return tieneFrame && tieneScan;
  }
  if (mimetype === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.slice(0, 4).toString('ascii') === 'RIFF' &&
      buffer.slice(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function assertPropietarioOAdmin(user, mascota) {
  // [RN-07] Solo el dueño o admin puede modificar/archivar; ajeno responde 404 (IDOR)
  if (user.rol !== 'admin' && mascota.dueno_id !== user.uid) {
    throw new AppError('NO_ENCONTRADO', 'Mascota no encontrada.', 404);
  }
}

export async function crearMascota(db, user, payload) {
  const reglas = await obtenerConfigReglas(db);
  const maxMascotas = reglas.max_mascotas_usuario ?? 10;

  // [RN-09] Máximo 10 mascotas activas por usuario
  const activasSnap = await db
    .collection('mascotas')
    .where('dueno_id', '==', user.uid)
    .where('eliminado', '==', false)
    .get();

  if (activasSnap.size >= maxMascotas) {
    throw new AppError(
      'RN-09',
      `Alcanzaste el límite de ${maxMascotas} mascotas activas por usuario.`,
      422
    );
  }

  const razaSnap = await db.collection('catalogo_razas').doc(payload.raza_id).get();
  if (!razaSnap.exists || razaSnap.data().activo === false) {
    throw new AppError('VALIDACION', 'La raza seleccionada no existe en el catálogo.', 400);
  }

  const userSnap = await db.collection('usuarios').doc(user.uid).get();
  const dueno = userSnap.data();
  const now = new Date().toISOString();
  const ref = db.collection('mascotas').doc();

  const nuevaMascota = {
    mascota_id: ref.id,
    dueno_id: user.uid,
    dueno_nombre: dueno?.nombre || '',
    raza_id: payload.raza_id,
    raza_nombre: razaSnap.data().nombre,
    nombre: payload.nombre,
    sexo: payload.sexo,
    fecha_nacimiento: payload.fecha_nacimiento,
    descripcion: payload.descripcion || '',
    premios: payload.premios || [],
    atributos_extra: payload.atributos_extra || {},
    disponible_cruza: false,
    ciudad: dueno?.ubicacion?.ciudad || '',
    geohash: dueno?.ubicacion?.geohash || '',
    pedigri: {
      numero_registro: '',
      entidad_emisora: '',
      estado: 'sin_documento',
      padre_registro: '',
      madre_registro: '',
      ruta_certificado: '',
      verificado_por: null,
      verificado_en: null,
      motivo_rechazo: null,
    },
    salud: {
      ...payload.salud,
      avalada_por_vet: false,
    },
    fotos: [],
    eliminado: false,
    creado_en: now,
    actualizado_en: now,
  };

  await ref.set(nuevaMascota);
  await db
    .collection('usuarios')
    .doc(user.uid)
    .update({
      'contadores.mascotas_activas': activasSnap.size + 1,
      actualizado_en: now,
    });

  return { ...nuevaMascota, edad_meses: calcularEdadMeses(nuevaMascota.fecha_nacimiento) };
}

export async function listarMisMascotas(db, uid) {
  const snap = await db
    .collection('mascotas')
    .where('dueno_id', '==', uid)
    .where('eliminado', '==', false)
    .orderBy('creado_en', 'desc')
    .get();

  return Promise.all(snap.docs.map(async (d) => {
    const m = d.data();
    const fotos = await agregarUrlsFotos(m.fotos || []);
    return { ...m, fotos, edad_meses: calcularEdadMeses(m.fecha_nacimiento) };
  }));
}

export async function agregarUrlsFotos(fotos) {
  return Promise.all(fotos.map(async (foto) => {
    if (!foto.ruta) return foto;
    if (/^https?:\/\//i.test(foto.ruta)) return { ...foto, url: foto.ruta };
    if (foto.url?.startsWith('/api/demo/uploads/')) return foto;
    return { ...foto, url: await generarUrlFirmada(foto.ruta, 3600) };
  }));
}

export async function obtenerDetalleMascota(db, user, mascotaId) {
  const snap = await db.collection('mascotas').doc(mascotaId).get();
  if (!snap.exists || snap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Mascota no encontrada.', 404);
  }

  const m = snap.data();
  const esDuenoOAdmin = m.dueno_id === user.uid || user.rol === 'admin';

  // [RN-17] Visibilidad pública limitada a mascotas verificadas y disponibles
  if (!esDuenoOAdmin && (m.pedigri?.estado !== 'verificado' || m.disponible_cruza !== true)) {
    throw new AppError('NO_ENCONTRADO', 'Mascota no encontrada.', 404);
  }

  const duenoSnap = await db.collection('usuarios').doc(m.dueno_id).get();
  const dueno = duenoSnap.exists ? duenoSnap.data() : null;

  const resultado = {
    ...m,
    fotos: await agregarUrlsFotos(m.fotos || []),
    edad_meses: calcularEdadMeses(m.fecha_nacimiento),
    // [RN-06] Solo datos públicos del dueño (nunca teléfono ni correo)
    dueno_reputacion: dueno?.reputacion?.total >= 3 ? dueno.reputacion : { promedio: null, total: 0 },
  };

  if (!esDuenoOAdmin && resultado.pedigri) {
    const { ruta_certificado: _omit, motivo_revision: _motivoRevision, ...pedigriPublico } = resultado.pedigri;
    resultado.pedigri = pedigriPublico;
    resultado.fotos = resultado.fotos.map(({ ruta: _ruta, ...foto }) => foto);
  }

  return resultado;
}

export async function editarMascota(db, user, mascotaId, payload) {
  const ref = db.collection('mascotas').doc(mascotaId);
  const snap = await ref.get();
  if (!snap.exists || snap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Mascota no encontrada.', 404);
  }

  const actual = snap.data();
  assertPropietarioOAdmin(user, actual);

  const updates = { ...payload, actualizado_en: new Date().toISOString() };

  if (payload.raza_id && payload.raza_id !== actual.raza_id) {
    const razaSnap = await db.collection('catalogo_razas').doc(payload.raza_id).get();
    if (!razaSnap.exists || razaSnap.data().activo === false) {
      throw new AppError('VALIDACION', 'La raza seleccionada no existe.', 400);
    }
    updates.raza_nombre = razaSnap.data().nombre;
  }

  if (payload.salud) {
    updates.salud = { ...payload.salud, avalada_por_vet: false };
  }

  const normalizarSalud = (salud = {}) => ({
    vacunas: (salud.vacunas || [])
      .map((vacuna) => ({ nombre: vacuna.nombre || '', fecha: vacuna.fecha || '' }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre) || a.fecha.localeCompare(b.fecha)),
    desparasitado: salud.desparasitado === true,
    ultima_revision: salud.ultima_revision || '',
  });
  const cambioSalud = Boolean(payload.salud) &&
    JSON.stringify(normalizarSalud(payload.salud)) !== JSON.stringify(normalizarSalud(actual.salud));

  // [RN-15] Cambios de identidad, pedigrí o salud requieren una nueva revisión administrativa.
  const cambioSensible =
    (payload.raza_id && payload.raza_id !== actual.raza_id) ||
    (payload.sexo && payload.sexo !== actual.sexo) ||
    (payload.fecha_nacimiento && payload.fecha_nacimiento !== actual.fecha_nacimiento);

  const requiereRevision = cambioSensible || cambioSalud;
  if (requiereRevision && actual.pedigri?.estado === 'verificado') {
    updates.pedigri = {
      ...actual.pedigri,
      estado: 'pendiente',
      verificado_por: null,
      verificado_en: null,
      motivo_revision: cambioSalud ? 'salud_actualizada' : 'datos_identidad_actualizados',
    };
    updates.disponible_cruza = false;
  }

  await ref.update(updates);
  if (requiereRevision && actual.pedigri?.estado === 'verificado') {
    // [RN-33] El cambio de datos sensibles mueve el perfil de verificado a pendiente.
    const ajustes = { mascotas_verificadas: -1, mascotas_pendientes: 1 };
    await incrementarEstadisticas(db, {
      ciudadId: slugCiudadEstadistica(actual.ciudad),
      ciudadNombre: actual.ciudad || 'Sin ciudad',
      global: ajustes,
      ciudad: ajustes,
    });
  }
  const updated = (await ref.get()).data();
  return { ...updated, edad_meses: calcularEdadMeses(updated.fecha_nacimiento) };
}

export async function cambiarDisponibilidad(db, user, mascotaId, disponible_cruza) {
  const ref = db.collection('mascotas').doc(mascotaId);
  const snap = await ref.get();
  if (!snap.exists || snap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Mascota no encontrada.', 404);
  }

  const mascota = snap.data();
  assertPropietarioOAdmin(user, mascota);

  if (disponible_cruza) {
    // [RN-17] Pedigrí verificado obligatorio para aparecer disponible
    if (mascota.pedigri?.estado !== 'verificado') {
      throw new AppError(
        'RN-17',
        'El pedigrí debe estar verificado por un administrador para activar disponibilidad.',
        422
      );
    }
    // [RN-08] Al menos 1 foto
    if (!mascota.fotos || mascota.fotos.length < 1) {
      throw new AppError('RN-08', 'La mascota requiere al menos 1 fotografía.', 422);
    }
    const reglas = await obtenerConfigReglas(db);
    validarEdadReproductiva(mascota.fecha_nacimiento, mascota.sexo, reglas);
    validarSaludMinima(mascota.salud);
  }

  await ref.update({
    disponible_cruza,
    actualizado_en: new Date().toISOString(),
  });
  return (await ref.get()).data();
}

export async function archivarMascota(db, user, mascotaId) {
  const ref = db.collection('mascotas').doc(mascotaId);
  const snap = await ref.get();
  if (!snap.exists || snap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Mascota no encontrada.', 404);
  }

  const mascota = snap.data();
  assertPropietarioOAdmin(user, mascota);

  // [RN-12] No se puede archivar una mascota con solicitud o match activo
  const matchesSnap = await db
    .collection('matches')
    .where('participantes_duenos', 'array-contains', mascota.dueno_id)
    .get();

  const tieneActivo = matchesSnap.docs.some((d) => {
    const m = d.data();
    if (m.eliminado === true) return false;
    const involucra =
      m.mascotas_involucradas?.macho_id === mascotaId ||
      m.mascotas_involucradas?.hembra_id === mascotaId;
    return involucra && ['like_enviado', 'match_confirmado'].includes(m.estado);
  });

  if (tieneActivo) {
    throw new AppError(
      'RN-12',
      'No puedes archivar una mascota con solicitudes o matches activos.',
      409
    );
  }

  const now = new Date().toISOString();
  // [RN-12] Borrado lógico obligatorio (nunca delete físico)
  await ref.update({
    eliminado: true,
    disponible_cruza: false,
    eliminado_por: user.uid,
    eliminado_en: now,
    actualizado_en: now,
  });

  if (mascota.pedigri?.estado === 'verificado' || mascota.pedigri?.estado === 'pendiente') {
    const campo = mascota.pedigri.estado === 'verificado' ? 'mascotas_verificadas' : 'mascotas_pendientes';
    const ajustes = { [campo]: -1 };
    await incrementarEstadisticas(db, {
      ciudadId: slugCiudadEstadistica(mascota.ciudad),
      ciudadNombre: mascota.ciudad || 'Sin ciudad',
      global: ajustes,
      ciudad: ajustes,
    });
  }

  const activasSnap = await db
    .collection('mascotas')
    .where('dueno_id', '==', mascota.dueno_id)
    .where('eliminado', '==', false)
    .get();

  await db
    .collection('usuarios')
    .doc(mascota.dueno_id)
    .update({
      'contadores.mascotas_activas': activasSnap.size,
      actualizado_en: now,
    });

  return { mascota_id: mascotaId, eliminado: true };
}

export async function registrarFotos(db, user, mascotaId, files) {
  const ref = db.collection('mascotas').doc(mascotaId);
  const snap = await ref.get();
  if (!snap.exists || snap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Mascota no encontrada.', 404);
  }

  const mascota = snap.data();
  assertPropietarioOAdmin(user, mascota);

  if (!files || files.length === 0) {
    throw new AppError('VALIDACION', 'Adjunta al menos una imagen.', 400);
  }

  const actuales = mascota.fotos || [];
  // [RN-09] Máximo 6 fotos por mascota (JPG/PNG/WebP <= 5 MB)
  if (actuales.length + files.length > 6) {
    throw new AppError('RN-09', 'Máximo 6 fotos permitidas por mascota.', 422);
  }

  const nuevas = [];
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const mime = (file.mimetype || '').toLowerCase();
    if (!ALLOWED_IMAGE_MIMES.has(mime) || file.size > MAX_IMAGE_BYTES || !verificarMagicBytes(file.buffer, mime)) {
      throw new AppError(
        'RN-09',
        'Cada foto debe ser JPG, PNG o WebP de máximo 5 MB.',
        400
      );
    }
    const ext = mime.split('/')[1] === 'jpeg' ? 'jpg' : mime.split('/')[1];
    const ruta = `usuarios/${mascota.dueno_id}/mascotas/${mascotaId}/fotos/${randomUUID()}.${ext}`;
    const subida = await subirArchivoPrivado({
      buffer: file.buffer,
      ruta,
      contentType: mime,
    });
    nuevas.push({
      ruta: subida.ruta,
      url: subida.url || null,
      principal: actuales.length === 0 && i === 0,
    });
  }

  const fotosFinales = [...actuales, ...nuevas];
  await ref.update({
    fotos: fotosFinales,
    actualizado_en: new Date().toISOString(),
  });
  return (await ref.get()).data();
}

export async function registrarPedigri(db, user, mascotaId, payload, file) {
  const ref = db.collection('mascotas').doc(mascotaId);
  const snap = await ref.get();
  if (!snap.exists || snap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Mascota no encontrada.', 404);
  }

  const mascota = snap.data();
  assertPropietarioOAdmin(user, mascota);

  if (!file) {
    throw new AppError('RN-13', 'Debes adjuntar el certificado de pedigrí en PDF o JPG.', 400);
  }

  const mime = (file.mimetype || '').toLowerCase();
  const formatosCertificado = new Map([
    ['application/pdf', { extension: 'pdf', valido: verificarMagicBytes(file.buffer, 'application/pdf') }],
    ['image/jpeg', { extension: 'jpg', valido: verificarMagicBytes(file.buffer, 'image/jpeg') }],
    ['image/jpg', { extension: 'jpg', valido: verificarMagicBytes(file.buffer, 'image/jpeg') }],
  ]);
  const formato = formatosCertificado.get(mime);
  // [RN-09] Certificado PDF o JPG/JPEG <= 10 MB
  if (!formato || file.size > MAX_PDF_BYTES || !formato.valido) {
    throw new AppError('RN-09', 'El certificado debe ser un PDF o una imagen JPG válida de máximo 10 MB.', 400);
  }

  const numeroNormalizado = normalizarNumeroPedigri(payload.numero_registro);
  const numeroAnterior = mascota.pedigri?.numero_registro
    ? normalizarNumeroPedigri(mascota.pedigri.numero_registro)
    : '';

  // [RN-16] Transacción para garantizar unicidad de numero_registro en registros_pedigri
  await db.runTransaction(async (tx) => {
    const regRef = db.collection('registros_pedigri').doc(numeroNormalizado);
    const regSnap = await tx.get(regRef);
    if (regSnap.exists && regSnap.data().mascota_id !== mascotaId) {
      throw new AppError(
        'RN-16',
        `El número de registro ${numeroNormalizado} ya está asignado a otro ejemplar.`,
        409
      );
    }
    tx.set(regRef, {
      numero_normalizado: numeroNormalizado,
      mascota_id: mascotaId,
      dueno_id: mascota.dueno_id,
    });

    if (numeroAnterior && numeroAnterior !== numeroNormalizado) {
      const antRef = db.collection('registros_pedigri').doc(numeroAnterior);
      await tx.set(antRef, { liberado: true, mascota_id: null });
    }
  });

  const ruta = `usuarios/${mascota.dueno_id}/mascotas/${mascotaId}/pedigri/certificado.${formato.extension}`;
  const subida = await subirArchivoPrivado({
    buffer: file.buffer,
    ruta,
    contentType: mime === 'image/jpg' ? 'image/jpeg' : mime,
  });

  const now = new Date().toISOString();
  // [RN-13] y [RN-15]: Al subir o cambiar pedigrí pasa a pendiente
  const nuevoPedigri = {
    numero_registro: numeroNormalizado,
    entidad_emisora: payload.entidad_emisora,
    estado: 'pendiente',
    padre_registro: payload.padre_registro ? normalizarNumeroPedigri(payload.padre_registro) : '',
    madre_registro: payload.madre_registro ? normalizarNumeroPedigri(payload.madre_registro) : '',
    ruta_certificado: subida.ruta,
    verificado_por: null,
    verificado_en: null,
    motivo_rechazo: null,
  };

  await ref.update({
    pedigri: nuevoPedigri,
    disponible_cruza: false,
    actualizado_en: now,
  });

  if (mascota.pedigri?.estado !== 'pendiente') {
    const ajustes = {
      mascotas_pendientes: 1,
      ...(mascota.pedigri?.estado === 'verificado' ? { mascotas_verificadas: -1 } : {}),
    };
    await incrementarEstadisticas(db, {
      ciudadId: slugCiudadEstadistica(mascota.ciudad),
      ciudadNombre: mascota.ciudad || 'Sin ciudad',
      global: ajustes,
      ciudad: ajustes,
    });
  }

  return (await ref.get()).data();
}

export async function obtenerUrlPedigri(db, user, mascotaId) {
  const snap = await db.collection('mascotas').doc(mascotaId).get();
  if (!snap.exists || snap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Mascota no encontrada.', 404);
  }
  const mascota = snap.data();
  assertPropietarioOAdmin(user, mascota);

  if (!mascota.pedigri?.ruta_certificado) {
    throw new AppError('NO_ENCONTRADO', 'La mascota no tiene certificado cargado.', 404);
  }

  const ruta = mascota.pedigri.ruta_certificado;
  const [url, contentType] = await Promise.all([
    generarUrlFirmada(ruta),
    Promise.resolve(obtenerMimeArchivo(ruta)),
  ]);
  return { url, contentType };
}
