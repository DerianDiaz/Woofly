/**
 * Crea una notificación persistente en usuarios/{uid}/notificaciones (RN-34).
 */
export async function crearNotificacion(
  db,
  { usuario_id, tipo, titulo, mensaje, referencia = '' }
) {
  // [RN-34] Notificación dirigida únicamente al destinatario
  const ref = db.collection('usuarios').doc(usuario_id).collection('notificaciones').doc();
  const notif = {
    notificacion_id: ref.id,
    tipo,
    titulo,
    mensaje,
    referencia,
    leida: false,
    creado_en: new Date().toISOString(),
  };
  await ref.set(notif);
  return notif;
}
