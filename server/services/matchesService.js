import { AppError } from '../lib/errors.js';
import { aplicarIncrementosEstadisticos, slugCiudadEstadistica } from '../lib/estadisticas.js';
import { validarEdadReproductiva, validarSaludMinima } from './mascotasService.js';

const ESTADOS_CHAT = new Set(['match_confirmado', 'cruza_realizada']);
const DIAS_BLOQUEO_RECHAZO = 30;
const DIAS_EXPIRACION_SOLICITUD = 14;

function fechaUtc(fecha = new Date()) {
  return fecha.toISOString();
}

function eventoEstado(estado, actor_id, fecha, motivo) {
  return {
    estado,
    actor_id,
    fecha,
    ...(motivo ? { motivo } : {}),
  };
}

function referenciaNotificacion(db, usuario_id, tipo, titulo, mensaje, referencia, fecha) {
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

function esMascotaElegible(mascota) {
  return mascota && mascota.eliminado !== true && mascota.disponible_cruza === true &&
    mascota.pedigri?.estado === 'verificado';
}

function validarCompatibilidad(macho, hembra) {
  // [RN-18] La solicitud requiere misma raza, sexos opuestos y dos dueños activos distintos.
  if (
    macho.sexo !== 'macho' ||
    hembra.sexo !== 'hembra' ||
    macho.raza_id !== hembra.raza_id ||
    macho.dueno_id === hembra.dueno_id ||
    !esMascotaElegible(macho) ||
    !esMascotaElegible(hembra)
  ) {
    throw new AppError(
      'RN-18',
      'Las mascotas deben ser de la misma raza, tener sexos opuestos, estar disponibles y tener pedigrí verificado.',
      422
    );
  }
}

function normalizarRegistro(valor) {
  return String(valor || '').trim().replace(/\s+/g, '').toUpperCase();
}

function validarLinaje(macho, hembra) {
  // [RN-23] Bloquea padres compartidos y parentesco directo registrado.
  const machoPadres = [macho.pedigri?.padre_registro, macho.pedigri?.madre_registro]
    .map(normalizarRegistro)
    .filter(Boolean);
  const hembraPadres = [hembra.pedigri?.padre_registro, hembra.pedigri?.madre_registro]
    .map(normalizarRegistro)
    .filter(Boolean);
  const machoRegistro = normalizarRegistro(macho.pedigri?.numero_registro);
  const hembraRegistro = normalizarRegistro(hembra.pedigri?.numero_registro);

  if (
    machoPadres.some((registro) => hembraPadres.includes(registro)) ||
    machoPadres.includes(hembraRegistro) ||
    hembraPadres.includes(machoRegistro)
  ) {
    throw new AppError('RN-23', 'No se permite una cruza entre perros con parentesco directo registrado.', 422);
  }
}

function assertParticipante(match, uid) {
  if (!match.participantes_duenos?.includes(uid)) {
    throw new AppError('NO_ENCONTRADO', 'Match no encontrado.', 404);
  }
}

function assertChatAbierto(match) {
  if (!ESTADOS_CHAT.has(match.estado)) {
    throw new AppError('RN-25', 'El chat se habilita cuando el match está confirmado.', 409);
  }
}

function assertPerfilActivo(perfil) {
  if (!perfil || perfil.eliminado === true || perfil.estado !== 'activo') {
    throw new AppError('RN-18', 'Una de las cuentas ya no está activa para recibir solicitudes.', 422);
  }
}

async function verificarDescansoHembra(db, transaction, hembraId, fechaActual) {
  // [RN-24] Una cruza confirmada en los últimos 12 meses bloquea nuevas solicitudes.
  const hace12Meses = new Date(fechaActual);
  hace12Meses.setUTCFullYear(hace12Meses.getUTCFullYear() - 1);
  const desde = hace12Meses.toISOString().slice(0, 10);
  const reportes = await transaction.get(
    db.collection('reportes_cruzas')
      .where('hembra_id', '==', hembraId)
      .where('fecha_cruza', '>=', desde)
  );
  const tieneCruzaReciente = reportes.docs.some((doc) =>
    ['confirmada', 'camada_registrada'].includes(doc.data().estado)
  );
  if (tieneCruzaReciente) {
    throw new AppError('RN-24', 'La hembra debe completar su periodo de descanso reproductivo.', 422);
  }
}

function fechaRechazoReciente(match, ahora) {
  const historial = Array.isArray(match.historial_estados) ? match.historial_estados : [];
  const evento = [...historial].reverse().find((item) => item.estado === 'rechazado');
  const fecha = evento?.fecha || match.actualizado_en || match.creado_en;
  const millis = Date.parse(fecha || '');
  return Number.isFinite(millis) && ahora.getTime() - millis < DIAS_BLOQUEO_RECHAZO * 86400000;
}

/** Crea o reabre una solicitud en una transacción Firestore. */
export async function crearSolicitudMatch(db, usuario, { miMascotaId, suMascotaId }) {
  // [RN-18]..[RN-20], [RN-23], [RN-24] Compatibilidad, duplicados, anti-spam y parentesco.
  if (miMascotaId === suMascotaId) {
    throw new AppError('RN-18', 'No puedes solicitar una cruza con tu propia mascota.', 422);
  }

  const ahora = new Date();
  const fecha = fechaUtc(ahora);
  const miRef = db.collection('mascotas').doc(miMascotaId);
  const suRef = db.collection('mascotas').doc(suMascotaId);
  const usuarioRef = db.collection('usuarios').doc(usuario.uid);
  const configRef = db.collection('configuracion').doc('reglas');
  const miSnap = await miRef.get();
  const suSnap = await suRef.get();

  if (!miSnap.exists || miSnap.data().eliminado === true || miSnap.data().dueno_id !== usuario.uid) {
    throw new AppError('NO_ENCONTRADO', 'Mascota propia no encontrada.', 404);
  }
  if (!suSnap.exists || suSnap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Mascota destino no encontrada.', 404);
  }

  const miMascota = miSnap.data();
  const machoId = miMascota.sexo === 'macho' ? miMascotaId : suMascotaId;
  const hembraId = miMascota.sexo === 'hembra' ? miMascotaId : suMascotaId;
  const matchRef = db.collection('matches').doc(`${machoId}_${hembraId}`);

  return db.runTransaction(async (transaction) => {
    const [machoSnap, hembraSnap, usuarioSnap, configSnap, matchSnap] = await Promise.all([
      transaction.get(db.collection('mascotas').doc(machoId)),
      transaction.get(db.collection('mascotas').doc(hembraId)),
      transaction.get(usuarioRef),
      transaction.get(configRef),
      transaction.get(matchRef),
    ]);
    if (!usuarioSnap.exists || usuarioSnap.data().estado !== 'activo') {
      throw new AppError('RN-04', 'Tu cuenta no está activa para enviar solicitudes.', 403);
    }
    const macho = machoSnap.data();
    const hembra = hembraSnap.data();
    validarCompatibilidad(macho, hembra);
    const mascotaDestino = suMascotaId === machoId ? macho : hembra;
    const mascotaSolicitante = miMascotaId === machoId ? macho : hembra;
    const uidReceptor = mascotaDestino.dueno_id;
    const config = configSnap.exists ? configSnap.data() : {};
    [macho, hembra].forEach((mascota) => {
      validarEdadReproductiva(mascota.fecha_nacimiento, mascota.sexo, config);
      validarSaludMinima(mascota.salud);
    });

    const perfilesRef = [macho.dueno_id, hembra.dueno_id].map((uid) => db.collection('usuarios').doc(uid));
    const perfilesSnap = await Promise.all(perfilesRef.map((ref) => transaction.get(ref)));
    perfilesSnap.forEach((snap) => assertPerfilActivo(snap.exists ? snap.data() : null));

    const ciudadStatsNombre = usuarioSnap.data().ubicacion?.ciudad || 'Sin ciudad';
    const ciudadStatsId = slugCiudadEstadistica(ciudadStatsNombre);
    const [estadisticaGlobalSnap, estadisticaCiudadSnap] = await Promise.all([
      transaction.get(db.collection('estadisticas').doc('global')),
      transaction.get(db.collection('estadisticas_ciudad').doc(ciudadStatsId)),
    ]);

    validarLinaje(macho, hembra);
    await verificarDescansoHembra(db, transaction, hembraId, fecha);

    const anterior = matchSnap.exists ? matchSnap.data() : null;
    if (anterior?.eliminado === true) {
      throw new AppError('RN-19', 'Esta solicitud no se puede volver a activar.', 409);
    }
    if (anterior && ['like_enviado', 'match_confirmado', 'cruza_realizada'].includes(anterior.estado)) {
      throw new AppError('RN-19', 'Ya existe una solicitud o match para este par de mascotas.', 409);
    }
    if (anterior?.estado === 'rechazado' && fechaRechazoReciente(anterior, ahora)) {
      throw new AppError('RN-19', 'Debes esperar 30 días después de un rechazo para volver a solicitar.', 409);
    }
    if (anterior && !['rechazado', 'cancelado', 'expirado'].includes(anterior.estado)) {
      throw new AppError('RN-19', 'La solicitud no puede reabrirse desde su estado actual.', 409);
    }

    const contadores = usuarioSnap.data().contadores || {};
    const solicitudesHoy = contadores.fecha === fecha.slice(0, 10)
      ? Number(contadores.solicitudes_hoy || 0)
      : 0;
    const maxSolicitudesDia = config.max_solicitudes_dia ?? 20;
    const maxPendientesMascota = config.max_solicitudes_pendientes_mascota ?? 10;
    // [RN-20] Limita solicitudes por usuario y pendientes por cada mascota.
    if (solicitudesHoy >= maxSolicitudesDia) {
      throw new AppError('RN-20', `Alcanzaste el límite de ${maxSolicitudesDia} solicitudes diarias.`, 429);
    }

    const pendientesPorMascota = await Promise.all([
      transaction.get(db.collection('matches')
        .where('mascotas_involucradas.macho_id', '==', machoId)
        .where('estado', '==', 'like_enviado')
        .limit(maxPendientesMascota)),
      transaction.get(db.collection('matches')
        .where('mascotas_involucradas.hembra_id', '==', hembraId)
        .where('estado', '==', 'like_enviado')
        .limit(maxPendientesMascota)),
    ]);
    if (pendientesPorMascota.some((snapshot) => snapshot.size >= maxPendientesMascota)) {
      throw new AppError('RN-20', `Una de las mascotas ya tiene ${maxPendientesMascota} solicitudes pendientes.`, 429);
    }

    const nuevoMatch = {
      match_id: matchRef.id,
      participantes_duenos: [...new Set([macho.dueno_id, hembra.dueno_id])],
      emisor_id: usuario.uid,
      receptor_id: uidReceptor,
      ciudad_stats_id: ciudadStatsId,
      ciudad_stats_nombre: ciudadStatsNombre,
      mascotas_involucradas: {
        macho_id: machoId,
        hembra_id: hembraId,
        raza_comun: macho.raza_id,
      },
      resumen: {
        macho_nombre: macho.nombre,
        hembra_nombre: hembra.nombre,
      },
      estado: 'like_enviado',
      historial_estados: [
        ...(Array.isArray(anterior?.historial_estados) ? anterior.historial_estados : []),
        eventoEstado('like_enviado', usuario.uid, fecha),
      ],
      expira_en: new Date(ahora.getTime() + DIAS_EXPIRACION_SOLICITUD * 86400000).toISOString(),
      ultimo_mensaje: anterior?.ultimo_mensaje || null,
      eliminado: false,
      creado_en: fecha,
      actualizado_en: fecha,
    };
    const notificacion = referenciaNotificacion(
      db,
      uidReceptor,
      'solicitud_recibida',
      'Nueva solicitud de cruza',
      `${mascotaSolicitante.nombre} quiere conectar con ${mascotaDestino.nombre}.`,
      '/matches',
      fecha
    );

    transaction.set(matchRef, nuevoMatch);
    transaction.update(usuarioRef, {
      'contadores.solicitudes_hoy': solicitudesHoy + 1,
      'contadores.fecha': fecha.slice(0, 10),
      actualizado_en: fecha,
    });
    transaction.set(notificacion.ref, notificacion.data);
    // [RN-33] Contadores agregados por ciudad de origen y raza, sin datos personales.
    const mesSolicitud = fecha.slice(0, 7);
    aplicarIncrementosEstadisticos(transaction, db, {
      ciudadId: ciudadStatsId,
      ciudadNombre: ciudadStatsNombre,
      globalActual: estadisticaGlobalSnap.exists ? estadisticaGlobalSnap.data() : {},
      ciudadActual: estadisticaCiudadSnap.exists ? estadisticaCiudadSnap.data() : {},
      global: {
        solicitudes_enviadas: 1,
        solicitudes_por_raza: { [macho.raza_id]: 1 },
        solicitudes_por_mes: { [mesSolicitud]: 1 },
      },
      ciudad: {
        solicitudes_enviadas: 1,
        solicitudes_por_mes: { [mesSolicitud]: 1 },
      },
    });
    return nuevoMatch;
  });
}

/** Lista matches del participante, filtrados por bandeja y paginados por cursor. */
export async function listarMatches(db, uid, { tipo = 'todas', limit = 20, cursor } = {}) {
  let query = db.collection('matches').where('participantes_duenos', 'array-contains', uid);
  if (tipo === 'recibidas') {
    query = db.collection('matches').where('receptor_id', '==', uid).where('estado', '==', 'like_enviado');
  } else if (tipo === 'enviadas') {
    query = db.collection('matches').where('emisor_id', '==', uid).where('estado', '==', 'like_enviado');
  } else if (tipo === 'confirmados') {
    query = query.where('estado', 'in', ['match_confirmado', 'cruza_realizada']);
  }
  query = query.orderBy('actualizado_en', 'desc');

  if (cursor) {
    const cursorSnap = await db.collection('matches').doc(cursor).get();
    if (!cursorSnap.exists || !cursorSnap.data().participantes_duenos?.includes(uid)) {
      throw new AppError('VALIDACION', 'Cursor de matches inválido.', 400);
    }
    query = query.startAfter(cursorSnap);
  }

  const snapshot = await query.limit(limit + 1).get();
  const hayMas = snapshot.docs.length > limit;
  const docs = hayMas ? snapshot.docs.slice(0, limit) : snapshot.docs;
  return {
    items: docs
      .map((doc) => ({ match_id: doc.id, ...doc.data() }))
      .filter((match) => match.eliminado !== true),
    next_cursor: hayMas ? docs.at(-1)?.id || null : null,
  };
}

/** Detalle de match; solo expone contacto de la contraparte tras confirmar. */
export async function obtenerMatch(db, uid, matchId) {
  const matchSnap = await db.collection('matches').doc(matchId).get();
  if (!matchSnap.exists || matchSnap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Match no encontrado.', 404);
  }
  const match = matchSnap.data();
  assertParticipante(match, uid);

  const [machoSnap, hembraSnap] = await Promise.all([
    db.collection('mascotas').doc(match.mascotas_involucradas.macho_id).get(),
    db.collection('mascotas').doc(match.mascotas_involucradas.hembra_id).get(),
  ]);
  const macho = machoSnap.exists ? machoSnap.data() : {};
  const hembra = hembraSnap.exists ? hembraSnap.data() : {};
  const contraUid = match.participantes_duenos.find((id) => id !== uid);
  const contraSnap = contraUid ? await db.collection('usuarios').doc(contraUid).get() : null;
  const contra = contraSnap?.exists ? contraSnap.data() : {};
  const confirmado = ESTADOS_CHAT.has(match.estado);

  return {
    match_id: matchId,
    estado: match.estado,
    emisor_id: match.emisor_id,
    receptor_id: match.receptor_id,
    participantes_duenos: match.participantes_duenos,
    mascotas_involucradas: match.mascotas_involucradas,
    resumen: match.resumen,
    creado_en: match.creado_en,
    actualizado_en: match.actualizado_en,
    expira_en: match.expira_en,
    ultimo_mensaje: match.ultimo_mensaje || null,
    mascotas: {
      macho: { mascota_id: match.mascotas_involucradas.macho_id, nombre: macho.nombre || match.resumen?.macho_nombre || '' },
      hembra: { mascota_id: match.mascotas_involucradas.hembra_id, nombre: hembra.nombre || match.resumen?.hembra_nombre || '' },
    },
    contraparte: {
      uid: contraUid,
      nombre: contra.nombre || 'Responsable Woofly',
      ciudad: contra.ubicacion?.ciudad || '',
      ...(confirmado ? { email: contra.email || '', telefono: contra.telefono || '' } : {}),
    },
  };
}

/** Solo el receptor puede rechazar una solicitud pendiente. */
export async function rechazarSolicitudMatch(db, uid, matchId) {
  // [RN-19] Conserva la fecha del rechazo para aplicar la espera de 30 días.
  const ref = db.collection('matches').doc(matchId);
  const fecha = fechaUtc();
  let resultado;
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists || snapshot.data().eliminado === true) {
      throw new AppError('NO_ENCONTRADO', 'Match no encontrado.', 404);
    }
    const match = snapshot.data();
    assertParticipante(match, uid);
    if (match.receptor_id !== uid) {
      throw new AppError('ROL', 'Solo quien recibió la solicitud puede rechazarla.', 403);
    }
    if (match.estado !== 'like_enviado') {
      throw new AppError('RN-22', 'La solicitud ya no está pendiente.', 409);
    }
    const notificacion = referenciaNotificacion(
      db, match.emisor_id, 'solicitud_rechazada', 'Solicitud rechazada',
      'La otra persona rechazó tu solicitud de cruza.', `/matches/${matchId}`, fecha
    );
    const actualizado = {
      ...match,
      estado: 'rechazado',
      historial_estados: [...(match.historial_estados || []), eventoEstado('rechazado', uid, fecha)],
      actualizado_en: fecha,
    };
    transaction.update(ref, {
      estado: actualizado.estado,
      historial_estados: actualizado.historial_estados,
      actualizado_en: fecha,
    });
    transaction.set(notificacion.ref, notificacion.data);
    resultado = actualizado;
  });
  return { match_id: matchId, estado: resultado.estado, actualizado_en: resultado.actualizado_en };
}

/** Solo el receptor puede aceptar; se vuelven a validar disponibilidad, pedigrí y reglas P1. */
export async function aceptarSolicitudMatch(db, uid, matchId) {
  // [RN-22], [RN-23], [RN-24] La compatibilidad se vuelve a comprobar antes de confirmar.
  const ref = db.collection('matches').doc(matchId);
  const fecha = fechaUtc();
  let resultado;
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists || snapshot.data().eliminado === true) {
      throw new AppError('NO_ENCONTRADO', 'Match no encontrado.', 404);
    }
    const match = snapshot.data();
    assertParticipante(match, uid);
    if (match.receptor_id !== uid) {
      throw new AppError('ROL', 'Solo quien recibió la solicitud puede aceptarla.', 403);
    }
    if (match.estado !== 'like_enviado') {
      throw new AppError('RN-22', 'La solicitud ya no está pendiente.', 409);
    }

    if (Date.parse(match.expira_en || '') <= Date.parse(fecha)) {
      const notificacion = referenciaNotificacion(
        db, match.emisor_id, 'solicitud_expirada', 'Solicitud expirada',
        'La solicitud de cruza expiró antes de ser aceptada.', `/matches/${matchId}`, fecha
      );
      resultado = {
        ...match,
        estado: 'expirado',
        historial_estados: [...(match.historial_estados || []), eventoEstado('expirado', 'sistema', fecha)],
        actualizado_en: fecha,
      };
      transaction.update(ref, {
        estado: resultado.estado,
        historial_estados: resultado.historial_estados,
        actualizado_en: fecha,
      });
      transaction.set(notificacion.ref, notificacion.data);
      return;
    }

    const [machoSnap, hembraSnap, emisorSnap, receptorSnap, configSnap] = await Promise.all([
      transaction.get(db.collection('mascotas').doc(match.mascotas_involucradas.macho_id)),
      transaction.get(db.collection('mascotas').doc(match.mascotas_involucradas.hembra_id)),
      transaction.get(db.collection('usuarios').doc(match.emisor_id)),
      transaction.get(db.collection('usuarios').doc(match.receptor_id)),
      transaction.get(db.collection('configuracion').doc('reglas')),
    ]);
    if (!machoSnap.exists || !hembraSnap.exists) {
      throw new AppError('NO_ENCONTRADO', 'Una de las mascotas ya no está disponible.', 404);
    }
    assertPerfilActivo(emisorSnap.exists ? emisorSnap.data() : null);
    assertPerfilActivo(receptorSnap.exists ? receptorSnap.data() : null);
    const macho = machoSnap.data();
    const hembra = hembraSnap.data();
    validarCompatibilidad(macho, hembra);
    const config = configSnap.exists ? configSnap.data() : {};
    [macho, hembra].forEach((mascota) => {
      validarEdadReproductiva(mascota.fecha_nacimiento, mascota.sexo, config);
      validarSaludMinima(mascota.salud);
    });
    validarLinaje(macho, hembra);
    await verificarDescansoHembra(db, transaction, match.mascotas_involucradas.hembra_id, fecha);

    const ciudadStatsId = match.ciudad_stats_id || slugCiudadEstadistica(match.ciudad_stats_nombre);
    const ciudadStatsNombre = match.ciudad_stats_nombre || 'Sin ciudad';
    const [estadisticaGlobalSnap, estadisticaCiudadSnap] = await Promise.all([
      transaction.get(db.collection('estadisticas').doc('global')),
      transaction.get(db.collection('estadisticas_ciudad').doc(ciudadStatsId)),
    ]);

    const notificacion = referenciaNotificacion(
      db, match.emisor_id, 'solicitud_aceptada', 'Solicitud aceptada',
      'Tu solicitud fue aceptada. Ya pueden conversar.', `/matches/${matchId}`, fecha
    );
    resultado = {
      ...match,
      estado: 'match_confirmado',
      historial_estados: [...(match.historial_estados || []), eventoEstado('match_confirmado', uid, fecha)],
      actualizado_en: fecha,
    };
    transaction.update(ref, {
      estado: resultado.estado,
      historial_estados: resultado.historial_estados,
      actualizado_en: fecha,
    });
    transaction.set(notificacion.ref, notificacion.data);
    // [RN-33] El denominador y numerador de tasa_match usan la misma ciudad de solicitud.
    const mesConfirmacion = fecha.slice(0, 7);
    aplicarIncrementosEstadisticos(transaction, db, {
      ciudadId: ciudadStatsId,
      ciudadNombre: ciudadStatsNombre,
      globalActual: estadisticaGlobalSnap.exists ? estadisticaGlobalSnap.data() : {},
      ciudadActual: estadisticaCiudadSnap.exists ? estadisticaCiudadSnap.data() : {},
      global: { matches_confirmados: 1, matches_por_mes: { [mesConfirmacion]: 1 } },
      ciudad: { matches_confirmados: 1, matches_por_mes: { [mesConfirmacion]: 1 } },
    });
  });
  return { match_id: matchId, estado: resultado.estado, actualizado_en: resultado.actualizado_en };
}

/** Cancelación del emisor pendiente o de cualquiera de los participantes confirmados. */
export async function cancelarMatch(db, uid, matchId, motivo) {
  const ref = db.collection('matches').doc(matchId);
  const fecha = fechaUtc();
  let resultado;
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists || snapshot.data().eliminado === true) {
      throw new AppError('NO_ENCONTRADO', 'Match no encontrado.', 404);
    }
    const match = snapshot.data();
    assertParticipante(match, uid);
    const esEmisorPendiente = match.estado === 'like_enviado' && match.emisor_id === uid;
    const esParticipanteConfirmado = match.estado === 'match_confirmado';
    if (!esEmisorPendiente && !esParticipanteConfirmado) {
      throw new AppError('RN-22', 'No puedes cancelar el match desde su estado actual.', 409);
    }
    const contraparte = match.participantes_duenos.find((id) => id !== uid);
    const notificacion = referenciaNotificacion(
      db, contraparte, 'match_cancelado', 'Solicitud cancelada',
      `La otra persona canceló la solicitud: ${motivo}`, `/matches/${matchId}`, fecha
    );
    resultado = {
      ...match,
      estado: 'cancelado',
      historial_estados: [...(match.historial_estados || []), eventoEstado('cancelado', uid, fecha, motivo)],
      actualizado_en: fecha,
    };
    transaction.update(ref, {
      estado: resultado.estado,
      historial_estados: resultado.historial_estados,
      actualizado_en: fecha,
    });
    transaction.set(notificacion.ref, notificacion.data);
  });
  return { match_id: matchId, estado: resultado.estado, actualizado_en: resultado.actualizado_en };
}

/** Obtiene los mensajes recientes; el cliente vuelve a consultar para sincronizar el chat. */
export async function listarMensajesMatch(db, uid, matchId, limit = 50) {
  const matchSnap = await db.collection('matches').doc(matchId).get();
  if (!matchSnap.exists || matchSnap.data().eliminado === true) {
    throw new AppError('NO_ENCONTRADO', 'Match no encontrado.', 404);
  }
  const match = matchSnap.data();
  assertParticipante(match, uid);
  assertChatAbierto(match);
  const snapshot = await db.collection('matches').doc(matchId).collection('mensajes')
    .orderBy('creado_en', 'desc')
    .limit(limit)
    .get();
  return snapshot.docs
    .map((doc) => ({ mensaje_id: doc.id, ...doc.data() }))
    .reverse();
}

/** Crea un mensaje inmutable y su notificación dentro de la misma transacción. */
export async function enviarMensajeMatch(db, uid, matchId, texto) {
  // [RN-25] Solo participantes de matches confirmados escriben mensajes inmutables (1..1000 chars).
  const matchRef = db.collection('matches').doc(matchId);
  const fecha = fechaUtc();
  const mensajeRef = matchRef.collection('mensajes').doc();
  let resultado;
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(matchRef);
    if (!snapshot.exists || snapshot.data().eliminado === true) {
      throw new AppError('NO_ENCONTRADO', 'Match no encontrado.', 404);
    }
    const match = snapshot.data();
    assertParticipante(match, uid);
    assertChatAbierto(match);
    const destinatario = match.participantes_duenos.find((id) => id !== uid);
    const notification = referenciaNotificacion(
      db, destinatario, 'mensaje_nuevo', 'Nuevo mensaje',
      'Tienes un mensaje nuevo en un match confirmado.', `/matches/${matchId}`, fecha
    );
    resultado = {
      mensaje_id: mensajeRef.id,
      autor_id: uid,
      texto,
      creado_en: fecha,
    };
    transaction.set(mensajeRef, resultado);
    transaction.update(matchRef, {
      ultimo_mensaje: { texto, autor_id: uid, creado_en: fecha },
      actualizado_en: fecha,
    });
    transaction.set(notification.ref, notification.data);
  });
  return resultado;
}
