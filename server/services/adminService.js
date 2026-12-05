import { AppError } from '../lib/errors.js';
import { registrarAuditoria } from '../lib/auditoria.js';
import { crearNotificacion } from '../lib/notificaciones.js';
import { calcularEdadMeses } from './mascotasService.js';

export async function listarVerificacionesPendientes(db) {
  const snap = await db
    .collection('mascotas')
    .where('pedigri.estado', '==', 'pendiente')
    .orderBy('actualizado_en', 'asc')
    .get();

  return snap.docs
    .map((d) => d.data())
    .filter((m) => m.eliminado !== true)
    .map((m) => ({
      ...m,
      edad_meses: calcularEdadMeses(m.fecha_nacimiento),
    }));
}

export async function listarUsuariosAdmin(db) {
  const snap = await db.collection('usuarios').orderBy('creado_en', 'desc').limit(100).get();
  return snap.docs
    .map((doc) => doc.data())
    .filter((usuario) => usuario.eliminado !== true);
}

export async function dictaminarPedigri(db, adminUser, mascotaId, { estado, motivo_rechazo }) {
  // [RN-14] Solo un admin puede verificar o rechazar pedigrí
  if (adminUser.rol !== 'admin') {
    throw new AppError('ROL', 'Solo un administrador puede verificar pedigríes (RN-14).', 403);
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
  };

  await ref.update({
    pedigri: nuevoPedigri,
    ...(aprobado ? {} : { disponible_cruza: false }),
    actualizado_en: now,
  });

  if (aprobado && antes.estado !== 'verificado') {
    const estRef = db.collection('estadisticas').doc('global');
    const estSnap = await estRef.get();
    const prevCount = estSnap.exists ? estSnap.data().mascotas_verificadas || 0 : 0;
    await estRef.set({ mascotas_verificadas: prevCount + 1 }, { merge: true });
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
