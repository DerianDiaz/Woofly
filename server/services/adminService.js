import { AppError } from '../lib/errors.js';
import { registrarAuditoria } from '../lib/auditoria.js';
import { crearNotificacion } from '../lib/notificaciones.js';
import { incrementarEstadisticas, slugCiudadEstadistica } from '../lib/estadisticas.js';
import { agregarUrlsFotos, calcularEdadMeses } from './mascotasService.js';

export async function listarVerificacionesPendientes(db) {
  const snap = await db
    .collection('mascotas')
    .where('pedigri.estado', '==', 'pendiente')
    .orderBy('actualizado_en', 'asc')
    .get();

  return Promise.all(snap.docs
    .map((d) => d.data())
    .filter((m) => m.eliminado !== true)
    .map(async (m) => ({
      ...m,
      fotos: (await agregarUrlsFotos(m.fotos || [])).map(({ url, principal }) => ({ url, principal })),
      edad_meses: calcularEdadMeses(m.fecha_nacimiento),
    })));
}

export async function listarUsuariosAdmin(db) {
  const snap = await db.collection('usuarios').orderBy('creado_en', 'desc').limit(100).get();
  return snap.docs
    .map((doc) => ({ ...doc.data(), uid: doc.id }))
    .filter((usuario) => usuario.eliminado !== true)
    .map((usuario) => ({
      uid: usuario.uid,
      nombre: usuario.nombre || '',
      email: usuario.email || '',
      telefono: usuario.telefono || '',
      perfil_criador: usuario.perfil_criador === true,
      rol: usuario.rol || 'usuario',
      estado: usuario.estado || 'activo',
      ubicacion: {
        ciudad: usuario.ubicacion?.ciudad || '',
        estado: usuario.ubicacion?.estado || '',
      },
      creado_en: usuario.creado_en || null,
    }));
}

export async function listarAuditoriaAdmin(db) {
  const snap = await db.collection('auditoria').orderBy('fecha', 'desc').limit(20).get();
  return snap.docs.map((doc) => ({ auditoria_id: doc.id, ...doc.data() }));
}

export async function actualizarEstadoUsuarioAdmin(db, adminUser, uid, { estado, motivo }) {
  const userRef = db.collection('usuarios').doc(uid);
  const auditRef = db.collection('auditoria').doc();
  const ahora = new Date().toISOString();
  let actualizado;

  await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(userRef);
    if (!snap.exists || snap.data().eliminado === true) {
      throw new AppError('NO_ENCONTRADO', 'Usuario no encontrado.', 404);
    }

    const antes = snap.data();
    if (!['activo', 'suspendido'].includes(antes.estado || 'activo')) {
      throw new AppError('ESTADO_INVALIDO', 'Solo se pueden cambiar cuentas activas o suspendidas.', 409);
    }
    if ((antes.estado || 'activo') === estado) {
      throw new AppError('ESTADO_SIN_CAMBIOS', 'La cuenta ya tiene ese estado.', 409);
    }
    if (uid === adminUser.uid && estado === 'suspendido') {
      throw new AppError('RN-32', 'No puedes suspender tu propia cuenta administrativa.', 409);
    }

    if (antes.rol === 'admin' && estado === 'suspendido') {
      const adminsActivos = await transaction.get(
        db.collection('usuarios').where('rol', '==', 'admin')
      );
      const quedanAdmins = adminsActivos.docs.filter((doc) => {
        const perfil = doc.data();
        return perfil.eliminado !== true && (perfil.estado || 'activo') === 'activo';
      });
      if (quedanAdmins.length <= 1) {
        throw new AppError('RN-32', 'No se puede suspender al último administrador activo.', 409);
      }
    }

    const despues = { estado, motivo };
    transaction.update(userRef, { estado, actualizado_en: ahora });
    transaction.set(auditRef, {
      auditoria_id: auditRef.id,
      actor_id: adminUser.uid,
      accion: estado === 'suspendido' ? 'SUSPENDER_USUARIO' : 'REACTIVAR_USUARIO',
      entidad: `usuarios/${uid}`,
      antes: { estado: antes.estado || 'activo' },
      despues,
      fecha: ahora,
    });
    actualizado = { uid, estado, actualizado_en: ahora };
  });

  let solicitudesCanceladas = 0;
  if (estado === 'suspendido') {
    const pendientes = await db
      .collection('matches')
      .where('participantes_duenos', 'array-contains', uid)
      .where('estado', '==', 'like_enviado')
      .get();
    const fecha = new Date().toISOString();
    for (let inicio = 0; inicio < pendientes.docs.length; inicio += 25) {
      const grupo = pendientes.docs.slice(inicio, inicio + 25);
      await Promise.all(
        grupo.map((doc) => {
          const match = doc.data();
          const historial = Array.isArray(match.historial_estados) ? match.historial_estados : [];
          return doc.ref.update({
            estado: 'cancelado',
            actualizado_en: fecha,
            historial_estados: [
              ...historial,
              { estado: 'cancelado', actor_id: adminUser.uid, fecha, motivo: `Cuenta suspendida: ${motivo}` },
            ],
          });
        })
      );
    }
    solicitudesCanceladas = pendientes.docs.length;
  }

  return { ...actualizado, solicitudes_canceladas: solicitudesCanceladas };
}

export async function dictaminarPedigri(db, adminUser, mascotaId, { estado, motivo_rechazo }) {
  // [RN-14] Solo un admin puede verificar o rechazar pedigrí
  if (adminUser.rol !== 'admin') {
    throw new AppError('ROL', 'Solo un administrador puede verificar pedigríes.', 403);
  }

  const ref = db.collection('mascotas').doc(mascotaId);
  const snap = await ref.get();
  if (!snap.exists || snap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Mascota no encontrada.', 404);
  }

  const mascota = snap.data();
  const antes = { estado: mascota.pedigri?.estado || 'sin_documento' };
  const now = new Date().toISOString();
  const aprobado = estado === 'verificado';

  const nuevoPedigri = {
    ...mascota.pedigri,
    estado,
    verificado_por: adminUser.uid,
    verificado_en: now,
    motivo_rechazo: aprobado ? null : motivo_rechazo,
    motivo_revision: null,
  };

  await ref.update({
    pedigri: nuevoPedigri,
    ...(aprobado ? {} : { disponible_cruza: false }),
    actualizado_en: now,
  });

  const ajustesEstadisticas = {};
  if (antes.estado === 'pendiente') ajustesEstadisticas.mascotas_pendientes = -1;
  if (aprobado && antes.estado !== 'verificado') ajustesEstadisticas.mascotas_verificadas = 1;
  if (!aprobado && antes.estado === 'verificado') ajustesEstadisticas.mascotas_verificadas = -1;
  if (Object.keys(ajustesEstadisticas).length > 0) {
    // [RN-33] Los contadores de verificación no contienen información personal.
    await incrementarEstadisticas(db, {
      ciudadId: slugCiudadEstadistica(mascota.ciudad),
      ciudadNombre: mascota.ciudad || 'Sin ciudad',
      global: ajustesEstadisticas,
      ciudad: ajustesEstadisticas,
    });
  }

  // [RN-31] Guardar en bitácora inmutable de auditoría
  await registrarAuditoria(db, {
    actor_id: adminUser.uid,
    accion: aprobado ? 'VERIFICAR_PEDIGRI' : 'RECHAZAR_PEDIGRI',
    entidad: `mascotas/${mascotaId}`,
    antes,
    despues: { estado, motivo_rechazo: nuevoPedigri.motivo_rechazo },
  });

  // [RN-34] Notificar al dueño de la mascota
  await crearNotificacion(db, {
    usuario_id: mascota.dueno_id,
    tipo: aprobado ? 'pedigri_verificado' : 'pedigri_rechazado',
    titulo: aprobado ? 'Pedigrí verificado' : 'Pedigrí rechazado',
    mensaje: aprobado
      ? `El pedigrí de ${mascota.nombre} fue verificado. Ya puedes activarla en Explorar.`
      : `El pedigrí de ${mascota.nombre} fue rechazado: ${motivo_rechazo}`,
    referencia: `/mascotas/${mascotaId}`,
  });

  return (await ref.get()).data();
}
