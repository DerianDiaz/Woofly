import { initializeApp } from 'firebase/app';
import {
  browserSessionPersistence,
  connectAuthEmulator,
  getAuth,
  setPersistence,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isDemoLocal =
  import.meta.env.MODE !== 'production' && import.meta.env.VITE_DEMO_LOCAL === 'true';

export const isFirebaseConfigured = Boolean(
  !isDemoLocal && firebaseConfig.apiKey && firebaseConfig.projectId
);

let app = null;
let auth = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);

  if (import.meta.env.VITE_USE_EMULATORS === 'true') {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  }
}

// Mantiene una sesión independiente por pestaña para que cambiar de cuenta en
// otra pestaña no cambie también el rol/perfil que se está usando aquí.
export const authPersistenceReady = auth
  ? setPersistence(auth, browserSessionPersistence)
  : Promise.resolve();

export { app, auth };
