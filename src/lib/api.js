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
    const token = sessionStorage.getItem('woofly_demo_token');
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  let res;
  try {
    res = await fetch(`/api${path}`, {
      ...options,
      headers,
    });
  } catch (cause) {
    const err = new Error(`No se pudo conectar con /api${path}. Revisa que la API esté iniciada y que el proxy esté disponible.`);
    err.codigo = 'API_SIN_CONEXION';
    err.cause = cause;
    throw err;
  }

  if (options.rawResponse) {
    if (!res.ok) {
      const contenidoError = await res.text();
      let jsonError = null;
      try { jsonError = contenidoError ? JSON.parse(contenidoError) : null; } catch { /* respuesta no JSON */ }
      const detalle = jsonError?.error?.mensaje || contenidoError.slice(0, 180);
      const err = new Error(detalle || `La API respondió HTTP ${res.status} en /api${path}.`);
      err.codigo = jsonError?.error?.codigo || 'ERROR_API';
      err.status = res.status;
      throw err;
    }
    return res;
  }

  const contenido = await res.text();
  let json = null;
  try {
    json = contenido ? JSON.parse(contenido) : null;
  } catch {
    // Conserva el texto para explicar respuestas HTML del proxy o del hosting.
  }

  if (!res.ok) {
    const detalle = json?.error?.mensaje || contenido.slice(0, 180);
    const err = new Error(detalle || `La API respondió HTTP ${res.status} en /api${path}.`);
    err.codigo = json?.error?.codigo || 'ERROR_API';
    err.status = res.status;
    throw err;
  }

  if (json === null) {
    const err = new Error(`La API respondió con un formato no válido en /api${path} (HTTP ${res.status}).`);
    err.codigo = 'RESPUESTA_API_INVALIDA';
    err.status = res.status;
    throw err;
  }

  return json;
}
