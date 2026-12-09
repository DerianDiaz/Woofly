export function slugCiudadEstadistica(ciudad) {
  const slug = String(ciudad || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || 'sin-ciudad';
}

function aplicarIncrementos(actual = {}, incrementos = {}, camposBase = {}) {
  const siguiente = { ...actual, ...camposBase };
  Object.entries(incrementos).forEach(([campo, cantidad]) => {
    if (cantidad && typeof cantidad === 'object' && !Array.isArray(cantidad)) {
      const mapa = { ...(actual[campo] || {}) };
      Object.entries(cantidad).forEach(([llave, delta]) => {
        mapa[llave] = Number(mapa[llave] || 0) + Number(delta || 0);
      });
      siguiente[campo] = mapa;
    } else {
      const valor = Number(actual[campo] || 0) + Number(cantidad || 0);
      siguiente[campo] = campo.startsWith('mascotas_') ? Math.max(0, valor) : valor;
    }
  });
  siguiente.actualizado_en = new Date().toISOString();
  return siguiente;
}

export function aplicarIncrementosEstadisticos(transaction, db, {
  ciudadId = 'sin-ciudad',
  ciudadNombre = 'Sin ciudad',
  globalActual = {},
  ciudadActual = {},
  global = {},
  ciudad = {},
}) {
  transaction.set(
    db.collection('estadisticas').doc('global'),
    aplicarIncrementos(globalActual, global),
    { merge: true }
  );
  transaction.set(
    db.collection('estadisticas_ciudad').doc(ciudadId),
    aplicarIncrementos(ciudadActual, ciudad, { ciudad_id: ciudadId, ciudad: ciudadNombre }),
    { merge: true }
  );
}

export async function incrementarEstadisticas(db, {
  ciudadId = 'sin-ciudad',
  ciudadNombre = 'Sin ciudad',
  global = {},
  ciudad = {},
}) {
  const globalRef = db.collection('estadisticas').doc('global');
  const ciudadRef = db.collection('estadisticas_ciudad').doc(ciudadId);
  return db.runTransaction(async (transaction) => {
    const [globalSnap, ciudadSnap] = await Promise.all([
      transaction.get(globalRef),
      transaction.get(ciudadRef),
    ]);
    aplicarIncrementosEstadisticos(transaction, db, {
      ciudadId,
      ciudadNombre,
      globalActual: globalSnap.exists ? globalSnap.data() : {},
      ciudadActual: ciudadSnap.exists ? ciudadSnap.data() : {},
      global,
      ciudad,
    });
  });
}

