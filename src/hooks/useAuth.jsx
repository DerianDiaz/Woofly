import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  auth,
  authPersistenceReady,
  isDemoLocal,
  isFirebaseConfigured,
} from '../lib/firebase.js';
import { apiFetch } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [loading, setLoading] = useState(isFirebaseConfigured || isDemoLocal);

  useEffect(() => {
    if (isDemoLocal) {
      const token = sessionStorage.getItem('woofly_demo_token');
      if (!token) {
        setLoading(false);
        return undefined;
      }
      apiFetch('/usuarios/me')
        .then((data) => {
          setPerfil(data);
          setUser({ uid: data.uid, email: data.email });
        })
        .catch(() => sessionStorage.removeItem('woofly_demo_token'))
        .finally(() => setLoading(false));
      return undefined;
    }

    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    let unsubscribe;
    let cancelled = false;

    authPersistenceReady
      .then(() => {
        if (cancelled) return;
        unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
          setUser(fbUser);
          if (fbUser) {
            try {
              const data = await apiFetch('/usuarios/me');
              setPerfil(data);
            } catch {
              setPerfil(null);
            }
          } else {
            setPerfil(null);
          }
          setLoading(false);
        });
      })
      .catch(() => {
        setLoading(false);
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const logout = async () => {
    sessionStorage.removeItem('woofly_demo_token');
    if (auth) await signOut(auth);
    setUser(null);
    setPerfil(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        perfil,
        setPerfil,
        setUser,
        loading,
        isFirebaseConfigured,
        isDemoLocal,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
