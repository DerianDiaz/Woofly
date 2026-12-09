import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import { getDemoDb, isDemoModeEnabled } from './demoStore.js';

let dbInstance = null;
let authInstance = null;

/**
 * Inicializa Firebase Admin SDK una sola vez por instancia de función (connection pooling).
 */
export function initFirebaseAdmin() {
  if (dbInstance && authInstance) return;

  if (isDemoModeEnabled()) {
    dbInstance = getDemoDb();
    authInstance = {
      verifyIdToken: async (token) => {
        if (typeof token !== 'string' || !token.startsWith('demo-token.')) {
          throw new Error('Token demo inválido');
        }
        const uid = token.slice('demo-token.'.length).trim();
        const snap = await dbInstance.collection('usuarios').doc(uid).get();
        const u = snap.exists ? snap.data() : null;
        return {
          uid,
          email: u?.email || `${uid}@woofly.test`,
          rol: u?.rol || 'usuario',
          email_verified: true,
        };
      },
      setCustomUserClaims: async () => {},
      revokeRefreshTokens: async () => {},
    };
    return;
  }

  if (process.env.USE_EMULATORS === 'true') {
    process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080';
    process.env.FIREBASE_AUTH_EMULATOR_HOST ||= '127.0.0.1:9099';
  }

  if (getApps().length === 0) {
    const projectId = process.env.FIREBASE_PROJECT_ID || 'woofly-local-dev';
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const rawKey = process.env.FIREBASE_PRIVATE_KEY;

    if (clientEmail && rawKey) {
      initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey: rawKey.replace(/\\n/g, '\n'),
        }),
      });
    } else {
      initializeApp({ projectId });
    }
  }

  dbInstance = getAdminFirestore();
  authInstance = getAdminAuth();
}

export function getDb() {
  if (!dbInstance) initFirebaseAdmin();
  return dbInstance;
}

export function getAuth() {
  if (!authInstance) initFirebaseAdmin();
  return authInstance;
}

export function setTestFirebaseAdapters({ db, auth }) {
  dbInstance = db;
  authInstance = auth;
}
