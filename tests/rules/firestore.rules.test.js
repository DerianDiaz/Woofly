import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const projectId = 'woofly-firestore-rules-test';
let testEnv;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: {
      rules: readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8'),
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'usuarios/ana'), {
      uid: 'ana',
      nombre: 'Ana',
      rol: 'usuario',
    });
    await setDoc(doc(db, 'usuarios/luis'), {
      uid: 'luis',
      nombre: 'Luis',
      rol: 'usuario',
    });
    await setDoc(doc(db, 'usuarios/ana/notificaciones/notif-1'), {
      titulo: 'Solicitud recibida',
      leida: false,
    });
    await setDoc(doc(db, 'mascotas/max'), { dueno_id: 'ana', nombre: 'Max' });
    await setDoc(doc(db, 'mascotas/luna'), { dueno_id: 'luis', nombre: 'Luna' });
    await setDoc(doc(db, 'matches/match-1'), {
      participantes_duenos: ['ana', 'luis'],
      estado: 'match_confirmado',
    });
    await setDoc(doc(db, 'matches/match-1/mensajes/msg-1'), {
      autor_id: 'ana',
      texto: 'Hola',
    });
    await setDoc(doc(db, 'matches/match-2'), {
      participantes_duenos: ['ana', 'luis'],
      estado: 'like_enviado',
    });
    await setDoc(doc(db, 'estadisticas/global'), {
      solicitudes_enviadas: 2,
      mascotas_pendientes: 1,
    });
    await setDoc(doc(db, 'estadisticas_ciudad/culiacan'), {
      ciudad: 'Culiacán',
      solicitudes_enviadas: 2,
    });
  });
});

afterAll(async () => {
  await testEnv?.cleanup();
});

describe('Reglas de seguridad de Firestore', () => {
  it('permite leer el perfil propio y bloquea perfiles ajenos a usuarios', async () => {
    const db = testEnv.authenticatedContext('ana').firestore();

    await assertSucceeds(getDoc(doc(db, 'usuarios/ana')));
    await assertFails(getDoc(doc(db, 'usuarios/luis')));
  });

  it('permite al admin leer perfiles y mascotas para moderación', async () => {
    const db = testEnv.authenticatedContext('admin', { rol: 'admin' }).firestore();

    await assertSucceeds(getDoc(doc(db, 'usuarios/ana')));
    await assertSucceeds(getDoc(doc(db, 'mascotas/max')));
  });

  it('solo permite leer una mascota al dueño o al admin', async () => {
    const ana = testEnv.authenticatedContext('ana').firestore();
    const luis = testEnv.authenticatedContext('luis').firestore();

    await assertSucceeds(getDoc(doc(ana, 'mascotas/max')));
    await assertFails(getDoc(doc(ana, 'mascotas/luna')));
    await assertFails(getDoc(doc(luis, 'mascotas/max')));
  });

  it('solo permite a un participante leer el match y sus mensajes', async () => {
    const participante = testEnv.authenticatedContext('ana').firestore();
    const ajeno = testEnv.authenticatedContext('omar').firestore();

    await assertSucceeds(getDoc(doc(participante, 'matches/match-1')));
    await assertSucceeds(getDoc(doc(participante, 'matches/match-1/mensajes/msg-1')));
    await assertFails(getDoc(doc(ajeno, 'matches/match-1')));
    await assertFails(getDoc(doc(ajeno, 'matches/match-1/mensajes/msg-1')));
  });

  it('deniega escrituras directas a colecciones de negocio', async () => {
    const db = testEnv.authenticatedContext('ana').firestore();

    await assertFails(updateDoc(doc(db, 'usuarios/ana'), { rol: 'admin' }));
    await assertFails(updateDoc(doc(db, 'mascotas/max'), { nombre: 'Editado' }));
    await assertFails(setDoc(doc(db, 'matches/match-3'), {
      participantes_duenos: ['ana', 'omar'],
    }));
    await assertFails(setDoc(doc(db, 'matches/match-1/mensajes/msg-2'), {
      autor_id: 'ana',
      texto: 'Mensaje directo',
    }));
  });

  it('solo permite marcar como leída una notificación propia', async () => {
    const ana = testEnv.authenticatedContext('ana').firestore();
    const luis = testEnv.authenticatedContext('luis').firestore();

    await assertSucceeds(updateDoc(doc(ana, 'usuarios/ana/notificaciones/notif-1'), {
      leida: true,
    }));
    await assertFails(updateDoc(doc(ana, 'usuarios/ana/notificaciones/notif-1'), {
      leida: false,
      titulo: 'Alterada',
    }));
    await assertFails(updateDoc(doc(luis, 'usuarios/ana/notificaciones/notif-1'), {
      leida: true,
    }));
  });

  it('deniega lecturas de colecciones protegidas a visitantes', async () => {
    const db = testEnv.unauthenticatedContext().firestore();

    await assertFails(getDoc(doc(db, 'usuarios/ana')));
    await assertFails(getDoc(doc(db, 'mascotas/max')));
    await assertFails(getDoc(doc(db, 'matches/match-1')));
  });

  it('solo permite a admin leer contadores internos de estadísticas', async () => {
    const usuario = testEnv.authenticatedContext('ana').firestore();
    const admin = testEnv.authenticatedContext('admin', { rol: 'admin' }).firestore();

    await assertFails(getDoc(doc(usuario, 'estadisticas/global')));
    await assertFails(getDoc(doc(usuario, 'estadisticas_ciudad/culiacan')));
    await assertSucceeds(getDoc(doc(admin, 'estadisticas/global')));
    await assertSucceeds(getDoc(doc(admin, 'estadisticas_ciudad/culiacan')));
  });
});
