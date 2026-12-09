const MESES_VISIBLES = 6;

function numero(valor) {
  const parsed = Number(valor || 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function tasaMatch(solicitudes, matches) {
  return solicitudes > 0 ? Number(((matches / solicitudes) * 100).toFixed(1)) : 0;
}

function ultimosMeses(hoy = new Date(), cantidad = MESES_VISIBLES) {
  return Array.from({ length: cantidad }, (_value, index) => {
    const date = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() - cantidad + index + 1, 1));
    return date.toISOString().slice(0, 7);
  });
}

function serieMensual(mapa = {}, meses = ultimosMeses()) {
  return meses.map((mes) => ({ mes, cantidad: numero(mapa[mes]) }));
}

function resumenContadores(data = {}) {
  const solicitudes = numero(data.solicitudes_enviadas);
  const matches = numero(data.matches_confirmados);
  return {
    mascotas_verificadas: numero(data.mascotas_verificadas),
    mascotas_pendientes: numero(data.mascotas_pendientes),
    solicitudes_enviadas: solicitudes,
    matches_confirmados: matches,
    cruzas_realizadas: numero(data.cruzas_realizadas),
    tasa_match: tasaMatch(solicitudes, matches),
  };
}

/** Lee solo documentos de contadores agregados; nunca consulta perfiles o mascotas. */
export async function obtenerEstadisticas(db, { publicas = false } = {}) {
  const globalSnap = await db.collection('estadisticas').doc('global').get();
  const global = globalSnap.exists ? globalSnap.data() : {};

  if (publicas) {
    const resumen = resumenContadores(global);
    return {
      totales: {
        solicitudes_enviadas: resumen.solicitudes_enviadas,
        matches_confirmados: resumen.matches_confirmados,
        cruzas_realizadas: resumen.cruzas_realizadas,
      },
    };
  }

  const ciudadesSnap = await db
    .collection('estadisticas_ciudad')
    .orderBy('solicitudes_enviadas', 'desc')
    .limit(50)
    .get();
  const meses = ultimosMeses();
  const ciudades = ciudadesSnap.docs.map((doc) => {
    const data = doc.data();
    const resumen = resumenContadores(data);
    return {
      ciudad_id: doc.id,
      ciudad: data.ciudad || 'Sin ciudad',
      ...resumen,
      cruzas_por_mes: serieMensual(data.cruzas_por_mes, meses),
    };
  });
  const resultado = {
    actualizado_en: global.actualizado_en || null,
    totales: resumenContadores(global),
    ciudades,
    cruzas_por_mes: serieMensual(global.cruzas_por_mes, meses),
  };

  const razasSnap = await db.collection('catalogo_razas').get();
  const nombresRaza = new Map(razasSnap.docs.map((doc) => [doc.id, doc.data().nombre || doc.id]));
  resultado.solicitudes_por_raza = Object.entries(global.solicitudes_por_raza || {})
    .map(([raza_id, solicitudes]) => ({ raza_id, raza: nombresRaza.get(raza_id) || raza_id, solicitudes: numero(solicitudes) }))
    .sort((a, b) => b.solicitudes - a.solicitudes)
    .slice(0, 10);
  resultado.ciudades.forEach((ciudad) => {
    const doc = ciudadesSnap.docs.find((item) => item.id === ciudad.ciudad_id);
    ciudad.solicitudes_por_mes = serieMensual(doc?.data()?.solicitudes_por_mes, meses);
    ciudad.matches_por_mes = serieMensual(doc?.data()?.matches_por_mes, meses);
  });
  resultado.solicitudes_por_mes = serieMensual(global.solicitudes_por_mes, meses);
  resultado.matches_por_mes = serieMensual(global.matches_por_mes, meses);
  return resultado;
}
