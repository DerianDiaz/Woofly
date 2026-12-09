import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../server/app.js';
import { createInMemoryFirestore } from '../../server/lib/demoStore.js';
import { setTestFirebaseAdapters } from '../../server/lib/firebaseAdmin.js';

const hoy = () => new Date().toISOString().slice(0, 10);

function fechaHaceMeses(meses) {
  const fecha = new Date();
  fecha.setUTCMonth(fecha.getUTCMonth() - meses);
  return fecha.toISOString().slice(0, 10);
}

function estadisticasIniciales() {
  return {
    solicitudes_enviadas: 0,
    matches_confirmados: 0,
    cruzas_realizadas: 0,
    mascotas_verificadas: 0,
    mascotas_pendientes: 0,
    solicitudes_por_raza: {},
    solicitudes_por_mes: {},
    matches_por_mes: {},
    cruzas_por_mes: {},
  };
}

function crearMascota(mascotaId, duenoId, sexo) {
  const fechaSalud = fechaHaceMeses(1);
  return {
    mascota_id: mascotaId,
    dueno_id: duenoId,
    nombre: mascotaId,
    raza_id: 'golden_retriever',
    sexo,
    fecha_nacimiento: fechaHaceMeses(36),
    disponible_cruza: true,
    eliminado: false,
    pedigri: {
      estado: 'verificado',
      numero_registro: `FCM-${mascotaId}`,
      padre_registro: '',
      madre_registro: '',
    },
    salud: {
      vacunas: [{ nombre: 'Rabia', fecha: fechaSalud }],
      desparasitado: true,
      ultima_revision: fechaSalud,
    },
  };
}

function semillaMatch(db, {
  id = 'macho_ana_hembra_luis',
  estado = 'like_enviado',
  expiraEn = new Date(Date.now() + 86400000).toISOString(),
} = {}) {
  db.seed('matches', id, {
    match_id: id,
    estado,
    emisor_id: 'uid_ana',
    receptor_id: 'uid_luis',
    participantes_duenos: ['uid_ana', 'uid_luis'],
    mascotas_involucradas: { macho_id: 'macho_ana', hembra_id: 'hembra_luis' },
    resumen: { macho_nombre: 'macho_ana', hembra_nombre: 'hembra_luis' },
    ciudad_stats_id: 'culiacan',
    ciudad_stats_nombre: 'Culiacán',
    expira_en: expiraEn,
    historial_estados: [{ estado, actor_id: 'uid_ana', fecha: new Date().toISOString() }],
    eliminado: false,
    creado_en: new Date().toISOString(),
    actualizado_en: new Date().toISOString(),
  });
  return id;
}

describe('Flujos cloud de matches, reportes y notificaciones', () => {
  let db;

  beforeEach(() => {
    db = createInMemoryFirestore();
    const fecha = hoy();
    db.seed('configuracion', 'reglas', {
      edad_min_meses: 18,
      edad_max_hembra_meses: 96,
      edad_max_macho_meses: 120,
      max_solicitudes_dia: 20,
      max_solicitudes_pendientes_mascota: 10,
    });
    db.seed('usuarios', 'uid_ana', {
      uid: 'uid_ana', nombre: 'Ana', email: 'ana@test.invalid', telefono: '6600000001',
      rol: 'usuario', estado: 'activo', ubicacion: { ciudad: 'Culiacán' },
      contadores: { solicitudes_hoy: 0, fecha }, eliminado: false,
    });
    db.seed('usuarios', 'uid_luis', {
      uid: 'uid_luis', nombre: 'Luis', email: 'luis@test.invalid', telefono: '6600000002',
      rol: 'usuario', estado: 'activo', ubicacion: { ciudad: 'Culiacán' },
      contadores: { solicitudes_hoy: 0, fecha }, eliminado: false,
    });
    db.seed('usuarios', 'uid_otro', {
      uid: 'uid_otro', nombre: 'Tercero', rol: 'usuario', estado: 'activo', eliminado: false,
    });
    db.seed('usuarios', 'uid_admin', {
      uid: 'uid_admin', nombre: 'Admin', rol: 'admin', estado: 'activo', eliminado: false,
    });
    db.seed('mascotas', 'macho_ana', crearMascota('macho_ana', 'uid_ana', 'macho'));
    db.seed('mascotas', 'hembra_luis', crearMascota('hembra_luis', 'uid_luis', 'hembra'));
    db.seed('mascotas', 'macho_luis', crearMascota('macho_luis', 'uid_luis', 'macho'));
    db.seed('mascotas', 'hembra_ana', crearMascota('hembra_ana', 'uid_ana', 'hembra'));
    db.seed('catalogo_razas', 'golden_retriever', { nombre: 'Golden Retriever' });
    db.seed('estadisticas', 'global', estadisticasIniciales());
    db.seed('estadisticas_ciudad', 'culiacan', { ...estadisticasIniciales(), ciudad: 'Culiacán' });

    setTestFirebaseAdapters({
      db,
      auth: {
        verifyIdToken: async (token) => {
          const uid = { ana: 'uid_ana', luis: 'uid_luis', otro: 'uid_otro', admin: 'uid_admin' }[token];
          if (!uid) throw new Error('Token inválido');
          return { uid, email_verified: true };
        },
      },
    });
  });

  async function solicitar(token = 'ana', miMascotaId = 'macho_ana', suMascotaId = 'hembra_luis') {
    return request(app)
      .post('/api/matches')
      .set('Authorization', `Bearer ${token}`)
      .send({ miMascotaId, suMascotaId });
  }

  async function leerDoc(coleccion, id) {
    return (await db.collection(coleccion).doc(id).get()).data();
  }

  it('aplica RN-18, RN-22, RN-25, RN-26 y RN-33 en solicitud, doble confirmación, avisos y contadores', async () => {
    const ajena = await solicitar('ana', 'macho_luis', 'hembra_luis');
    expect(ajena.status).toBe(404);

    const creada = await solicitar();
    expect(creada.status).toBe(201);
    const matchId = creada.body.match_id;
    expect(creada.body.estado).toBe('like_enviado');

    const statsSolicitud = await leerDoc('estadisticas', 'global');
    expect(statsSolicitud.solicitudes_enviadas).toBe(1);
    expect(statsSolicitud.solicitudes_por_raza.golden_retriever).toBe(1);

    const avisosLuis = await request(app).get('/api/notificaciones').set('Authorization', 'Bearer luis');
    expect(avisosLuis.status).toBe(200);
    const avisoSolicitud = avisosLuis.body.find((item) => item.tipo === 'solicitud_recibida');
    expect(avisoSolicitud).toBeDefined();
    expect(avisosLuis.body.some((item) => item.tipo === 'solicitud_recibida')).toBe(true);
    const avisosAnaIniciales = await request(app).get('/api/notificaciones').set('Authorization', 'Bearer ana');
    expect(avisosAnaIniciales.body.some((item) => item.tipo === 'solicitud_recibida')).toBe(false);

    const lecturaAjena = await request(app)
      .patch(`/api/notificaciones/${avisoSolicitud.notificacion_id}/leida`)
      .set('Authorization', 'Bearer ana')
      .send({});
    expect(lecturaAjena.status).toBe(404);

    const emisorNoAcepta = await request(app)
      .patch(`/api/matches/${matchId}/aceptar`)
      .set('Authorization', 'Bearer ana')
      .send({});
    expect(emisorNoAcepta.status).toBe(403);

    const aceptada = await request(app)
      .patch(`/api/matches/${matchId}/aceptar`)
      .set('Authorization', 'Bearer luis')
      .send({});
    expect(aceptada.status).toBe(200);
    expect(aceptada.body.estado).toBe('match_confirmado');
    expect((await leerDoc('estadisticas', 'global')).matches_confirmados).toBe(1);

    const mensaje = await request(app)
      .post(`/api/matches/${matchId}/mensajes`)
      .set('Authorization', 'Bearer ana')
      .send({ texto: 'Hola, confirmemos los datos de la cruza.' });
    expect(mensaje.status).toBe(201);
    const avisosChatLuis = await request(app).get('/api/notificaciones').set('Authorization', 'Bearer luis');
    expect(avisosChatLuis.body.some((item) => item.tipo === 'mensaje_nuevo')).toBe(true);

    const dobleAceptacion = await request(app)
      .patch(`/api/matches/${matchId}/aceptar`)
      .set('Authorization', 'Bearer luis')
      .send({});
    expect(dobleAceptacion.status).toBe(409);

    const mensajesAjeno = await request(app)
      .get(`/api/matches/${matchId}/mensajes`)
      .set('Authorization', 'Bearer otro');
    expect(mensajesAjeno.status).toBe(404);

    const reporteCreado = await request(app)
      .post('/api/reportes')
      .set('Authorization', 'Bearer ana')
      .send({ match_id: matchId, fecha_cruza: hoy() });
    expect(reporteCreado.status).toBe(201);
    const reporteId = reporteCreado.body.reporte_id;
    expect(reporteCreado.body.estado).toBe('pendiente_confirmacion');

    const reportePendienteAjeno = await request(app)
      .get(`/api/reportes/${reporteId}`)
      .set('Authorization', 'Bearer otro');
    expect(reportePendienteAjeno.status).toBe(404);

    const noEsDobleConfirmacion = await request(app)
      .patch(`/api/reportes/${reporteId}/confirmar`)
      .set('Authorization', 'Bearer ana')
      .send({ accion: 'confirmar' });
    expect(noEsDobleConfirmacion.status).toBe(403);

    const avisosPendientesLuis = await request(app)
      .get('/api/notificaciones')
      .set('Authorization', 'Bearer luis');
    const avisoReporte = avisosPendientesLuis.body.find((item) => item.tipo === 'reporte_por_confirmar');
    expect(avisoReporte).toBeDefined();

    const lecturaPropia = await request(app)
      .patch(`/api/notificaciones/${avisoReporte.notificacion_id}/leida`)
      .set('Authorization', 'Bearer luis')
      .send({});
    expect(lecturaPropia.status).toBe(200);
    expect(lecturaPropia.body.leida).toBe(true);

    const confirmada = await request(app)
      .patch(`/api/reportes/${reporteId}/confirmar`)
      .set('Authorization', 'Bearer luis')
      .send({ accion: 'confirmar' });
    expect(confirmada.status).toBe(200);
    expect(confirmada.body.estado).toBe('confirmada');
    expect(confirmada.body.confirmado_por).toEqual(['uid_ana', 'uid_luis']);
    expect((await leerDoc('matches', matchId)).estado).toBe('cruza_realizada');

    const dobleConfirmacion = await request(app)
      .patch(`/api/reportes/${reporteId}/confirmar`)
      .set('Authorization', 'Bearer luis')
      .send({ accion: 'confirmar' });
    expect(dobleConfirmacion.status).toBe(409);

    const avisosAna = await request(app).get('/api/notificaciones').set('Authorization', 'Bearer ana');
    expect(avisosAna.body.some((item) => item.tipo === 'solicitud_aceptada')).toBe(true);
    expect(avisosAna.body.some((item) => item.tipo === 'reporte_confirmado')).toBe(true);

    const global = await leerDoc('estadisticas', 'global');
    const ciudad = await leerDoc('estadisticas_ciudad', 'culiacan');
    expect(global).toMatchObject({ solicitudes_enviadas: 1, matches_confirmados: 1, cruzas_realizadas: 1 });
    expect(ciudad).toMatchObject({ solicitudes_enviadas: 1, matches_confirmados: 1, cruzas_realizadas: 1 });

    const privadas = await request(app)
      .get('/api/estadisticas')
      .set('Authorization', 'Bearer admin');
    expect(privadas.status).toBe(200);
    expect(privadas.body.totales.tasa_match).toBe(100);
    expect(privadas.body.ciudades[0].cruzas_realizadas).toBe(1);

    const publicas = await request(app).get('/api/estadisticas/publicas');
    expect(publicas.body.totales).toEqual({
      solicitudes_enviadas: 1,
      matches_confirmados: 1,
      cruzas_realizadas: 1,
    });
  });

  it('limita rechazo y cancelación a las transiciones RN-22 y aplica el bloqueo RN-19', async () => {
    const creada = await solicitar();
    const matchId = creada.body.match_id;

    const emisorRechaza = await request(app)
      .patch(`/api/matches/${matchId}/rechazar`)
      .set('Authorization', 'Bearer ana')
      .send({});
    expect(emisorRechaza.status).toBe(403);

    const rechazada = await request(app)
      .patch(`/api/matches/${matchId}/rechazar`)
      .set('Authorization', 'Bearer luis')
      .send({});
    expect(rechazada.status).toBe(200);
    expect(rechazada.body.estado).toBe('rechazado');

    const avisosEmisor = await request(app).get('/api/notificaciones').set('Authorization', 'Bearer ana');
    expect(avisosEmisor.body.some((item) => item.tipo === 'solicitud_rechazada')).toBe(true);

    const aceptarRechazada = await request(app)
      .patch(`/api/matches/${matchId}/aceptar`)
      .set('Authorization', 'Bearer luis')
      .send({});
    expect(aceptarRechazada.status).toBe(409);

    const reapertura = await solicitar();
    expect(reapertura.status).toBe(409);
    expect(reapertura.body.error.codigo).toBe('RN-19');
  });

  it('permite cancelar solo al emisor mientras la solicitud está pendiente', async () => {
    const creada = await solicitar();
    const matchId = creada.body.match_id;

    const receptorCancela = await request(app)
      .patch(`/api/matches/${matchId}/cancelar`)
      .set('Authorization', 'Bearer luis')
      .send({ motivo: 'No puedo continuar' });
    expect(receptorCancela.status).toBe(409);

    const sinMotivo = await request(app)
      .patch(`/api/matches/${matchId}/cancelar`)
      .set('Authorization', 'Bearer ana')
      .send({});
    expect(sinMotivo.status).toBe(400);

    const cancelada = await request(app)
      .patch(`/api/matches/${matchId}/cancelar`)
      .set('Authorization', 'Bearer ana')
      .send({ motivo: 'Cambio de planes' });
    expect(cancelada.status).toBe(200);
    expect(cancelada.body.estado).toBe('cancelado');

    const cancelarCerrada = await request(app)
      .patch(`/api/matches/${matchId}/cancelar`)
      .set('Authorization', 'Bearer ana')
      .send({ motivo: 'Otro intento' });
    expect(cancelarCerrada.status).toBe(409);

    const avisosLuis = await request(app).get('/api/notificaciones').set('Authorization', 'Bearer luis');
    expect(avisosLuis.body.some((item) => item.tipo === 'match_cancelado')).toBe(true);
  });

  it('expira una solicitud vencida al intentar aceptarla y avisa al emisor', async () => {
    const matchId = semillaMatch(db, {
      expiraEn: new Date(Date.now() - 1000).toISOString(),
    });

    const respuesta = await request(app)
      .patch(`/api/matches/${matchId}/aceptar`)
      .set('Authorization', 'Bearer luis')
      .send({});
    expect(respuesta.status).toBe(200);
    expect(respuesta.body.estado).toBe('expirado');
    expect((await leerDoc('estadisticas', 'global')).matches_confirmados).toBe(0);

    const avisosAna = await request(app).get('/api/notificaciones').set('Authorization', 'Bearer ana');
    expect(avisosAna.body.some((item) => item.tipo === 'solicitud_expirada')).toBe(true);
  });

  it('aplica el límite diario y el máximo de solicitudes pendientes por mascota (RN-20)', async () => {
    db.seed('configuracion', 'reglas', {
      edad_min_meses: 18,
      edad_max_hembra_meses: 96,
      edad_max_macho_meses: 120,
      max_solicitudes_dia: 1,
      max_solicitudes_pendientes_mascota: 1,
    });
    db.seed('usuarios', 'uid_ana', {
      ...(await leerDoc('usuarios', 'uid_ana')),
      contadores: { solicitudes_hoy: 1, fecha: hoy() },
    });

    const limiteDiario = await solicitar();
    expect(limiteDiario.status).toBe(429);
    expect(limiteDiario.body.error.codigo).toBe('RN-20');

    db.seed('usuarios', 'uid_ana', {
      ...(await leerDoc('usuarios', 'uid_ana')),
      contadores: { solicitudes_hoy: 0, fecha: hoy() },
    });
    db.seed('matches', 'pendiente_hembra', {
      estado: 'like_enviado',
      participantes_duenos: ['uid_ana', 'uid_luis'],
      mascotas_involucradas: { macho_id: 'macho_luis', hembra_id: 'hembra_luis' },
      eliminado: false,
    });

    const limitePendientes = await solicitar();
    expect(limitePendientes.status).toBe(429);
    expect(limitePendientes.body.error.codigo).toBe('RN-20');
  });
});
