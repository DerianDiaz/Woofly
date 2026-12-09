import { AppError } from '../lib/errors.js';

/** Las consultas se limitan a la subcolección del UID verificado. */
export async function listarNotificaciones(db, uid, limit = 30) {
  const snapshot = await db.collection('usuarios').doc(uid).collection('notificaciones')
    .orderBy('creado_en', 'desc')
    .limit(limit)
    .get();
  return snapshot.docs.map((doc) => ({ notificacion_id: doc.id, ...doc.data() }));
}

/** Un usuario solo puede marcar como leída una notificación de su propia subcolección. */
export async function marcarNotificacionLeida(db, uid, notificacionId) {
  const ref = db.collection('usuarios').doc(uid).collection('notificaciones').doc(notificacionId);
  const snap = await ref.get();
  if (!snap.exists) throw new AppError('NO_ENCONTRADO', 'Notificación no encontrada.', 404);
  if (snap.data().leida !== true) {
    await ref.update({ leida: true, leida_en: new Date().toISOString() });
  }
  return { notificacion_id: notificacionId, leida: true };
}
