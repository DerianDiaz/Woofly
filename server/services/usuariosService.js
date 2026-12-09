import { AppError } from '../lib/errors.js';
import { calcularGeohash } from '../lib/geo.js';

export async function crearPerfilUsuario(db, auth, authUser, payload) {
  const userRef = db.collection('usuarios').doc(authUser.uid);
  const existing = await userRef.get();
  if (existing.exists) {
    throw new AppError('CONFLICTO', 'El perfil de usuario ya existe.', 409);
  }

  // [RN-03] El rol y el estado se asignan exclusivamente en el servidor
  const rol = 'usuario';
  const estado = 'activo';

  // [RN-05] Guardar ubicación con geohash
  const geohash = calcularGeohash(payload.ubicacion.lat, payload.ubicacion.lng);
  const now = new Date().toISOString();

  const nuevoPerfil = {
    uid: authUser.uid,
    nombre: payload.nombre,
    email: authUser.email || '',
    telefono: payload.telefono,
    perfil_criador: payload.perfil_criador === true,
    rol,
    estado,
    ubicacion: {
      ...payload.ubicacion,
      geohash,
    },
    reputacion: { promedio: 0, total: 0 },
    contadores: {
      mascotas_activas: 0,
      solicitudes_hoy: 0,
      fecha: now.slice(0, 10),
    },
    eliminado: false,
    creado_en: now,
    actualizado_en: now,
  };

  await userRef.set(nuevoPerfil);

  // [RN-03] Custom claim en Firebase Auth
  if (typeof auth?.setCustomUserClaims === 'function') {
    await auth.setCustomUserClaims(authUser.uid, { rol });
  }

  return nuevoPerfil;
}

export async function obtenerPerfilPropio(db, uid) {
  const snap = await db.collection('usuarios').doc(uid).get();
  if (!snap.exists || snap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Perfil de usuario no encontrado.', 404);
  }
  return snap.data();
}

export async function actualizarPerfilPropio(db, uid, payload) {
  const userRef = db.collection('usuarios').doc(uid);
  const snap = await userRef.get();
  if (!snap.exists || snap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Perfil de usuario no encontrado.', 404);
  }

  const now = new Date().toISOString();
  const updates = { actualizado_en: now };

  if (payload.nombre !== undefined) updates.nombre = payload.nombre;
  if (payload.telefono !== undefined) updates.telefono = payload.telefono;
  if (payload.perfil_criador !== undefined) updates.perfil_criador = payload.perfil_criador;

  let nuevoGeohash = null;
  if (payload.ubicacion) {
    // [RN-05] Recalcular geohash al actualizar ubicación
    nuevoGeohash = calcularGeohash(payload.ubicacion.lat, payload.ubicacion.lng);
    updates.ubicacion = {
      ...payload.ubicacion,
      geohash: nuevoGeohash,
    };
  }

  await userRef.update(updates);

  // Sincronizar copias desnormalizadas en mascotas activas (ciudad, geohash, dueno_nombre)
  if (payload.nombre !== undefined || payload.ubicacion) {
    const mascotasSnap = await db
      .collection('mascotas')
      .where('dueno_id', '==', uid)
      .where('eliminado', '==', false)
      .get();

    const petUpdates = { actualizado_en: now };
    if (payload.nombre !== undefined) petUpdates.dueno_nombre = payload.nombre;
    if (payload.ubicacion) {
      petUpdates.ciudad = payload.ubicacion.ciudad;
      petUpdates.geohash = nuevoGeohash;
    }

    await Promise.all(mascotasSnap.docs.map((doc) => doc.ref.update(petUpdates)));
  }

  const updated = await userRef.get();
  return updated.data();
}

export async function obtenerPerfilPublico(db, uid) {
  const snap = await db.collection('usuarios').doc(uid).get();
  if (!snap.exists || snap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Usuario no encontrado.', 404);
  }
  const u = snap.data();
  const reputacion = u.reputacion || { promedio: 0, total: 0 };

  // [RN-06] Nunca exponer teléfono ni correo en perfil público
  return {
    uid: u.uid,
    nombre: u.nombre,
    perfil_criador: u.perfil_criador === true,
    ciudad: u.ubicacion?.ciudad || '',
    estado: u.ubicacion?.estado || '',
    reputacion: reputacion.total >= 3 ? reputacion : { promedio: null, total: 0 },
  };
}
