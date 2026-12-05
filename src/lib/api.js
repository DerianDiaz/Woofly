import { auth, isDemoLocal } from './firebase.js';

export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (auth?.currentUser) {
    const token = await auth.currentUser.getIdToken();
    headers.set('Authorization', `Bearer ${token}`);
  } else if (isDemoLocal) {
    const token = localStorage.getItem('woofly_demo_token');
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  if (options.rawResponse) {
    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      const err = new Error(errJson?.error?.mensaje || 'Error en la solicitud');
      err.codigo = errJson?.error?.codigo;
      err.status = res.status;
      throw err;
    }
    return res;
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(json?.error?.mensaje || 'Error al comunicarse con la API');
    err.codigo = json?.error?.codigo || 'ERROR_API';
    err.status = res.status;
    throw err;
  }

  return json;
}
