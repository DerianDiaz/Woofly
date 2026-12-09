import { AppError } from '../lib/errors.js';
import { aplicarIncrementosEstadisticos, slugCiudadEstadistica } from '../lib/estadisticas.js';

function fechaUtc(date = new Date()) {
  return date.toISOString();
}

function eventoEstado(estado, actor_id, fecha) {
  return { estado, actor_id, fecha };
}

function notificacionTransaccional(db, usuario_id, tipo, titulo, mensaje, referencia, fecha) {
  const ref = db.collection('usuarios').doc(usuario_id).collection('notificaciones').doc();
  return {
    ref,
    data: {
      notificacion_id: ref.id,
      tipo,
      titulo,
      mensaje,
      referencia,
      leida: false,
      creado_en: fecha,
    },
  };
}

function assertParticipante(reporte, uid) {
  if (!reporte.participantes_duenos?.includes(uid)) {
    throw new AppError('NO_ENCONTRADO', 'Reporte no encontrado.', 404);
  }
}

function fechaEsFutura(fecha, ahora = new Date()) {
  const diaActualUtc = ahora.toISOString().slice(0, 10);
  return fecha > diaActualUtc;
}

/** Registra el reporte único asociado al match y notifica al otro participante (RN-26, RN-34). */
export async function crearReporteCruza(db, uid, { match_id, fecha_cruza, lugar = '' }) {
  const matchRef = db.collection('matches').doc(match_id);
  const reporteRef = db.collection('reportes_cruzas').doc();
  const fecha = fechaUtc();
  if (fechaEsFutura(fecha_cruza, new Date(fecha))) {
    throw new AppError('RN-26', 'La fecha de la cruza no puede ser futura.', 422);
  }

  let resultado;
  await db.runTransaction(async (transaction) => {
    const matchSnap = await transaction.get(matchRef);
    if (!matchSnap.exists || matchSnap.data().eliminado === true) {
      throw new AppError('NO_ENCONTRADO', 'Match no encontrado.', 404);
    }
    const match = matchSnap.data();
    if (!match.participantes_duenos?.includes(uid)) {
      throw new AppError('NO_ENCONTRADO', 'Match no encontrado.', 404);
    }
    if (match.estado !== 'match_confirmado') {
      throw new AppError('RN-26', 'Solo puedes reportar una cruza sobre un match confirmado.', 409);
    }
    if (match.reporte_cruza_id) {
      throw new AppError('RN-26', 'Este match ya tiene un reporte de cruza.', 409);
    }

    const otroParticipante = match.participantes_duenos.find((participante) => participante !== uid);
    if (!otroParticipante) {
      throw new AppError('NO_ENCONTRADO', 'Match no encontrado.', 404);
    }
    const reporte = {
      reporte_id: reporteRef.id,
      match_id,
      participantes_duenos: match.participantes_duenos,
      macho_id: match.mascotas_involucradas.macho_id,
      hembra_id: match.mascotas_involucradas.hembra_id,
      resumen: match.resumen || {},
      registrado_por: uid,
      confirmado_por: [uid],
      fecha_cruza,
      lugar,
      estado: 'pendiente_confirmacion',
      creado_en: fecha,
      actualizado_en: fecha,
    };
    const notificacion = notificacionTransaccional(
      db,
      otroParticipante,
      'reporte_por_confirmar',
      'Confirma el reporte de cruza',
      `La otra persona registró una cruza de ${match.resumen?.macho_nombre || 'un perro'} y ${match.resumen?.hembra_nombre || 'una perra'}.`,
      `/cruzas/${reporteRef.id}`,
      fecha
    );

    transaction.set(reporteRef, reporte);
    transaction.update(matchRef, { reporte_cruza_id: reporteRef.id, actualizado_en: fecha });
    transaction.set(notificacion.ref, notificacion.data);
    resultado = reporte;
  });
  return resultado;
}

/** Lista únicamente reportes del usuario autenticado con cursor compuesto. */
export async function listarReportesCruza(db, uid, { limit = 20, cursor } = {}) {
  let query = db.collection('reportes_cruzas')
    .where('participantes_duenos', 'array-contains', uid)
    .orderBy('actualizado_en', 'desc');
  if (cursor) {
    const cursorSnap = await db.collection('reportes_cruzas').doc(cursor).get();
    if (!cursorSnap.exists || !cursorSnap.data().participantes_duenos?.includes(uid)) {
      throw new AppError('VALIDACION', 'Cursor de reportes invÃ¡lido.', 400);
    }
    query = query.startAfter(cursorSnap);
  }
  const snapshot = await query.limit(limit + 1).get();
  const hayMas = snapshot.docs.length > limit;
  const docs = hayMas ? snapshot.docs.slice(0, limit) : snapshot.docs;
  return {
    items: docs.map((doc) => ({ reporte_id: doc.id, ...doc.data() })),
    next_cursor: hayMas ? docs.at(-1)?.id || null : null,
  };
}

export async function obtenerReporteCruza(db, uid, reporteId) {
  const snap = await db.collection('reportes_cruzas').doc(reporteId).get();
  if (!snap.exists) throw new AppError('NO_ENCONTRADO', 'Reporte no encontrado.', 404);
  const reporte = snap.data();
  assertParticipante(reporte, uid);
  return { reporte_id: snap.id, ...reporte };
}

/** Confirma o disputa el reporte; el match avanza solo con confirmación de ambos. */
export async function responderReporteCruza(db, uid, reporteId, { accion, motivo }) {
  const reporteRef = db.collection('reportes_cruzas').doc(reporteId);
  const fecha = fechaUtc();
  let resultado;
  await db.runTransaction(async (transaction) => {
    const reporteSnap = await transaction.get(reporteRef);
    if (!reporteSnap.exists) throw new AppError('NO_ENCONTRADO', 'Reporte no encontrado.', 404);
    const reporte = reporteSnap.data();
    assertParticipante(reporte, uid);
    if (reporte.estado !== 'pendiente_confirmacion') {
      throw new AppError('RN-26', 'El reporte ya recibió una respuesta.', 409);
    }
    if (reporte.registrado_por === uid) {
      throw new AppError('RN-26', 'La otra persona debe responder el reporte.', 403);
    }

    const matchRef = db.collection('matches').doc(reporte.match_id);
    const matchSnap = await transaction.get(matchRef);
    if (!matchSnap.exists || matchSnap.data().eliminado === true) {
      throw new AppError('NO_ENCONTRADO', 'Match no encontrado.', 404);
    }
    const match = matchSnap.data();
    if (match.reporte_cruza_id !== reporteId || match.estado !== 'match_confirmado') {
      throw new AppError('RN-26', 'El match ya no admite cambios en este reporte.', 409);
    }

    const confirmados = [...new Set([...(reporte.confirmado_por || []), uid])];
    const esDisputa = accion === 'disputar';
    const confirmado = !esDisputa && reporte.participantes_duenos.every((id) => confirmados.includes(id));
    const updatedReport = {
      ...reporte,
      confirmado_por: esDisputa ? reporte.confirmado_por : confirmados,
      estado: esDisputa ? 'disputada' : confirmado ? 'confirmada' : 'pendiente_confirmacion',
      ...(esDisputa ? { motivo_disputa: motivo, disputado_por: uid } : {}),
      actualizado_en: fecha,
    };
    let estadisticas;
    if (confirmado) {
      const ciudadStatsNombre = match.ciudad_stats_nombre || 'Sin ciudad';
      const ciudadStatsId = match.ciudad_stats_id || slugCiudadEstadistica(ciudadStatsNombre);
      const [globalStatsSnap, cityStatsSnap] = await Promise.all([
        transaction.get(db.collection('estadisticas').doc('global')),
        transaction.get(db.collection('estadisticas_ciudad').doc(ciudadStatsId)),
      ]);
      estadisticas = {
        ciudadStatsNombre,
        ciudadStatsId,
        globalActual: globalStatsSnap.exists ? globalStatsSnap.data() : {},
        ciudadActual: cityStatsSnap.exists ? cityStatsSnap.data() : {},
      };
    }

    transaction.update(reporteRef, {
      confirmado_por: updatedReport.confirmado_por,
      estado: updatedReport.estado,
      ...(esDisputa ? { motivo_disputa: motivo, disputado_por: uid } : {}),
      actualizado_en: fecha,
    });

    const contraparte = reporte.registrado_por;
    const notificacion = notificacionTransaccional(
      db,
      contraparte,
      esDisputa ? 'reporte_disputado' : 'reporte_confirmado',
      esDisputa ? 'Reporte disputado' : 'Cruza confirmada',
      esDisputa
        ? `La otra persona disputó el reporte: ${motivo}`
        : 'La otra persona confirmó el reporte de cruza.',
      `/cruzas/${reporteId}`,
      fecha
    );
    transaction.set(notificacion.ref, notificacion.data);

    if (confirmado) {
      const historial = Array.isArray(match.historial_estados) ? match.historial_estados : [];
      transaction.update(matchRef, {
        estado: 'cruza_realizada',
        historial_estados: [...historial, eventoEstado('cruza_realizada', 'sistema', fecha)],
        actualizado_en: fecha,
      });

      const mesCruza = reporte.fecha_cruza.slice(0, 7);
      aplicarIncrementosEstadisticos(transaction, db, {
        ciudadId: estadisticas.ciudadStatsId,
        ciudadNombre: estadisticas.ciudadStatsNombre,
        globalActual: estadisticas.globalActual,
        ciudadActual: estadisticas.ciudadActual,
        global: { cruzas_realizadas: 1, cruzas_por_mes: { [mesCruza]: 1 } },
        ciudad: { cruzas_realizadas: 1, cruzas_por_mes: { [mesCruza]: 1 } },
      });
    }
    resultado = updatedReport;
  });
  return resultado;
}

/** Registra una valoración única por dueño y reporte; actualiza la reputación del otro dueño (RN-28). */
export async function valorarReporteCruza(db, uid, reporteId, { puntuacion, comentario = '' }) {
  const reporteRef = db.collection('reportes_cruzas').doc(reporteId);
  const fecha = fechaUtc();
  let resultado;
  await db.runTransaction(async (transaction) => {
    const reporteSnap = await transaction.get(reporteRef);
    if (!reporteSnap.exists) throw new AppError('NO_ENCONTRADO', 'Reporte no encontrado.', 404);
    const reporte = reporteSnap.data();
    assertParticipante(reporte, uid);
    if (reporte.estado !== 'confirmada' && reporte.estado !== 'camada_registrada') {
      throw new AppError('RN-28', 'Solo puedes valorar una cruza confirmada por ambas personas.', 409);
    }
    const destinatarioId = reporte.participantes_duenos.find((participante) => participante !== uid);
    if (!destinatarioId || destinatarioId === uid) {
      throw new AppError('RN-28', 'No puedes valorarte a ti mismo.', 409);
    }
    const valoraciones = Array.isArray(reporte.valoraciones) ? reporte.valoraciones : [];
    if (valoraciones.some((valoracion) => valoracion.autor_id === uid)) {
      throw new AppError('RN-28', 'Ya enviaste una valoración para este reporte.', 409);
    }
    const usuarioRef = db.collection('usuarios').doc(destinatarioId);
    const usuarioSnap = await transaction.get(usuarioRef);
    if (!usuarioSnap.exists) throw new AppError('NO_ENCONTRADO', 'Usuario no encontrado.', 404);
    const usuario = usuarioSnap.data();
    const reputacion = usuario.reputacion || { promedio: 0, total: 0 };
    const totalAnterior = Number.isInteger(reputacion.total) && reputacion.total > 0 ? reputacion.total : 0;
    const promedioAnterior = Number.isFinite(reputacion.promedio) ? reputacion.promedio : 0;
    const total = totalAnterior + 1;
    const promedio = Math.round(((promedioAnterior * totalAnterior + puntuacion) / total) * 100) / 100;
    const nuevaValoracion = { autor_id: uid, destinatario_id: destinatarioId, puntuacion, comentario, creado_en: fecha };
    transaction.update(reporteRef, {
      valoraciones: [...valoraciones, nuevaValoracion],
      actualizado_en: fecha,
    });
    transaction.update(usuarioRef, { reputacion: { promedio, total } });
    resultado = { reporte_id: reporteId, ...reporte, valoraciones: [...valoraciones, nuevaValoracion], actualizado_en: fecha };
  });
  return resultado;
}
