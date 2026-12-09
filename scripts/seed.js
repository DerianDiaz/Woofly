import 'dotenv/config';
import { getDb, initFirebaseAdmin } from '../server/lib/firebaseAdmin.js';
import { RAZAS_INICIALES } from '../shared/catalogos.js';

async function runSeed() {
  initFirebaseAdmin();
  const db = getDb();

  await db.collection('configuracion').doc('reglas').set(
    {
      edad_min_meses: 18,
      edad_max_hembra_meses: 96,
      edad_max_macho_meses: 120,
      dias_expiracion_solicitud: 14,
      dias_bloqueo_rechazo: 30,
      max_mascotas_usuario: 10,
      max_solicitudes_dia: 20,
      max_solicitudes_pendientes_mascota: 10,
      dias_minimos_camada: 55,
    },
    { merge: true }
  );

  for (const raza of RAZAS_INICIALES) {
    await db.collection('catalogo_razas').doc(raza.raza_id).set(raza, { merge: true });
  }

  await db.collection('estadisticas').doc('global').set(
    {
      mascotas_verificadas: 0,
      mascotas_pendientes: 0,
      solicitudes_enviadas: 0,
      matches_confirmados: 0,
      cruzas_realizadas: 0,
      solicitudes_por_raza: {},
      solicitudes_por_mes: {},
      matches_por_mes: {},
      cruzas_por_mes: {},
    },
    { merge: true }
  );

  console.log(`[Seed] Cargadas ${RAZAS_INICIALES.length} razas y configuracion/reglas.`);
}

runSeed().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
