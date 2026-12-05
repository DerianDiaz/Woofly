import { createClient } from '@supabase/supabase-js';
import { isDemoModeEnabled, uploadedBuffers } from './demoStore.js';
import { AppError } from './errors.js';

let supabaseClient = null;
let demoFileSeq = 1;

function getSupabaseClient() {
  if (supabaseClient) return supabaseClient;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new AppError(
      'STORAGE_CONFIG',
      'Faltan credenciales de Supabase Storage en variables de entorno.',
      500
    );
  }
  supabaseClient = createClient(url, key, {
    auth: { persistSession: false },
  });
  return supabaseClient;
}

function getBucketName() {
  return process.env.SUPABASE_BUCKET || 'woofly-archivos';
}

export async function subirArchivoPrivado({ buffer, ruta, contentType }) {
  if (isDemoModeEnabled()) {
    const id = `demo-file-${demoFileSeq++}`;
    uploadedBuffers.set(id, { buffer, contentType });
    return {
      ruta: id,
      url: `/api/demo/uploads/${id}`,
    };
  }

  const client = getSupabaseClient();
  const { error } = await client.storage.from(getBucketName()).upload(ruta, buffer, {
    contentType,
    upsert: true,
  });

  if (error) {
    throw new AppError('STORAGE_UPLOAD', 'No se pudo subir el archivo a Supabase Storage.', 502);
  }

  return { ruta };
}

export async function generarUrlFirmada(ruta, expiresInSeconds = 300) {
  if (isDemoModeEnabled()) {
    return `/api/demo/uploads/${ruta}`;
  }

  const client = getSupabaseClient();
  const { data, error } = await client.storage
    .from(getBucketName())
    .createSignedUrl(ruta, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new AppError('STORAGE_URL', 'No se pudo generar el enlace temporal del archivo.', 502);
  }

  return data.signedUrl;
}

export function obtenerMimeArchivo(ruta) {
  const demoFile = uploadedBuffers.get(ruta);
  if (demoFile?.contentType) return demoFile.contentType;
  const extension = String(ruta || '').split('.').pop().toLowerCase();
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'pdf') return 'application/pdf';
  return 'application/octet-stream';
}
