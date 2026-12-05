/**
 * Registra una acción administrativa inmutable en la colección auditoria (RN-31).
 */
export async function registrarAuditoria(db, { actor_id, accion, entidad, antes = null, despues = null }) {
  // [RN-31] Auditoría inmutable escrita únicamente por el servidor
  const ref = db.collection('auditoria').doc();
  const registro = {
    auditoria_id: ref.id,
    actor_id,
    accion,
    entidad,
    antes,
    despues,
    fecha: new Date().toISOString(),
  };
  await ref.set(registro);
  return registro;
}
