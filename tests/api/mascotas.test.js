import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createInMemoryFirestore } from '../../server/lib/demoStore.js';
import { setTestFirebaseAdapters } from '../../server/lib/firebaseAdmin.js';

vi.mock('../../server/lib/supabaseStorage.js', () => ({
  subirArchivoPrivado: vi.fn(async ({ ruta }) => ({ ruta, url: `/mock/${ruta}` })),
  generarUrlFirmada: vi.fn(async (ruta) => `https://signed.mock/${ruta}`),
  obtenerMimeArchivo: vi.fn((ruta) => ruta.endsWith('.jpg') ? 'image/jpeg' : 'application/pdf'),
}));

import app from '../../server/app.js';

function fechaHaceMeses(meses) {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - meses);
  return d.toISOString().slice(0, 10);
}

describe('Mascotas, Supabase Storage y Verificación Admin (RN-07..RN-17)', () => {
  let mockDb;

  beforeEach(() => {
    mockDb = createInMemoryFirestore();

    mockDb.seed('configuracion', 'reglas', {
      edad_min_meses: 18,
      edad_max_hembra_meses: 96,
      edad_max_macho_meses: 120,
      max_mascotas_usuario: 10,
    });

    mockDb.seed('catalogo_razas', 'golden_retriever', {
      raza_id: 'golden_retriever',
      nombre: 'Golden Retriever',
      activo: true,
    });
    mockDb.seed('catalogo_razas', 'labrador_retriever', {
      raza_id: 'labrador_retriever',
      nombre: 'Labrador Retriever',
      activo: true,
    });

    mockDb.seed('usuarios', 'uid_ana', {
      uid: 'uid_ana',
      nombre: 'Ana López',
      rol: 'usuario',
      estado: 'activo',
      ubicacion: { ciudad: 'Guamúchil', geohash: '9ecq0' },
      contadores: { mascotas_activas: 0 },
      eliminado: false,
    });
    mockDb.seed('usuarios', 'uid_luis', {
      uid: 'uid_luis',
      nombre: 'Luis García',
      rol: 'usuario',
      estado: 'activo',
      ubicacion: { ciudad: 'Culiacán', geohash: '9ecc0' },
      contadores: { mascotas_activas: 0 },
      eliminado: false,
    });
    mockDb.seed('usuarios', 'uid_admin', {
      uid: 'uid_admin',
      nombre: 'Admin',
      rol: 'admin',
      estado: 'activo',
      eliminado: false,
    });

    setTestFirebaseAdapters({
      db: mockDb,
      auth: {
        verifyIdToken: async (token) => {
          if (token === 'tok-ana') return { uid: 'uid_ana', email_verified: true };
          if (token === 'tok-luis') return { uid: 'uid_luis', email_verified: true };
          if (token === 'tok-admin') return { uid: 'uid_admin', email_verified: true };
          throw new Error('Unauthorized');
        },
      },
    });
  });

  async function crearPerro({ token = 'tok-ana', meses = 24, rabiaMeses = 2 } = {}) {
    const res = await request(app)
      .post('/api/mascotas')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nombre: 'Max',
        raza_id: 'golden_retriever',
        sexo: 'macho',
        fecha_nacimiento: fechaHaceMeses(meses),
        descripcion: 'Saludable y dócil',
        salud: {
          vacunas: [{ nombre: 'Rabia', fecha: fechaHaceMeses(rabiaMeses) }],
          desparasitado: true,
          ultima_revision: fechaHaceMeses(1),
        },
      });
    expect(res.status).toBe(201);
    return res.body;
  }

  it('RN-07 (IDOR): Usuario A recibe 404 al editar o archivar mascota de Usuario B', async () => {
    const petLuis = await crearPerro({ token: 'tok-luis' });

    const editRes = await request(app)
      .patch(`/api/mascotas/${petLuis.mascota_id}`)
      .set('Authorization', 'Bearer tok-ana')
      .send({ nombre: 'Hack' });
    expect(editRes.status).toBe(404);

    const delRes = await request(app)
      .delete(`/api/mascotas/${petLuis.mascota_id}`)
      .set('Authorization', 'Bearer tok-ana');
    expect(delRes.status).toBe(404);
  });

  it('RN-16: Rechaza con 409 número de pedigrí duplicado', async () => {
    const p1 = await crearPerro({ token: 'tok-ana' });
    const p2 = await crearPerro({ token: 'tok-luis' });
    const fakePdf = Buffer.from('%PDF-1.4\ntest\n%%EOF');

    const up1 = await request(app)
      .post(`/api/mascotas/${p1.mascota_id}/pedigri`)
      .set('Authorization', 'Bearer tok-ana')
      .field('numero_registro', 'FCM-2026-001')
      .field('entidad_emisora', 'FCM')
      .attach('archivo', fakePdf, { filename: 'ped.pdf', contentType: 'application/pdf' });
    expect(up1.status).toBe(200);
    expect(up1.body.pedigri.estado).toBe('pendiente');

    const up2 = await request(app)
      .post(`/api/mascotas/${p2.mascota_id}/pedigri`)
      .set('Authorization', 'Bearer tok-luis')
      .field('numero_registro', ' fcm-2026-001 ')
      .field('entidad_emisora', 'FCM')
      .attach('archivo', fakePdf, { filename: 'ped2.pdf', contentType: 'application/pdf' });
    expect(up2.status).toBe(409);
    expect(up2.body.error.codigo).toBe('RN-16');
  });

  it('RN-14, RN-10, RN-11, RN-15: Flujo de verificación admin, disponibilidad y reinicio al editar', async () => {
    const petJoven = await crearPerro({ token: 'tok-ana', meses: 6 });
    const fakePdf = Buffer.from('%PDF-1.4\ntest\n%%EOF');
    const fakeImg = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    await request(app)
      .post(`/api/mascotas/${petJoven.mascota_id}/fotos`)
      .set('Authorization', 'Bearer tok-ana')
      .attach('fotos', fakeImg, { filename: 'foto.png', contentType: 'image/png' });

    await request(app)
      .post(`/api/mascotas/${petJoven.mascota_id}/pedigri`)
      .set('Authorization', 'Bearer tok-ana')
      .field('numero_registro', 'FCM-2026-500')
      .field('entidad_emisora', 'FCM')
      .attach('archivo', fakePdf, { filename: 'ped.pdf', contentType: 'application/pdf' });

    // Usuario normal no puede verificar (RN-14)
    const noAdmin = await request(app)
      .patch(`/api/admin/verificaciones/${petJoven.mascota_id}`)
      .set('Authorization', 'Bearer tok-ana')
      .send({ estado: 'verificado' });
    expect(noAdmin.status).toBe(403);

    // Admin aprueba
    const adminOk = await request(app)
      .patch(`/api/admin/verificaciones/${petJoven.mascota_id}`)
      .set('Authorization', 'Bearer tok-admin')
      .send({ estado: 'verificado' });
    expect(adminOk.status).toBe(200);
    expect(adminOk.body.pedigri.estado).toBe('verificado');

    // Perro de 6 meses falla RN-10 al activar disponibilidad
    const dispJoven = await request(app)
      .patch(`/api/mascotas/${petJoven.mascota_id}/disponibilidad`)
      .set('Authorization', 'Bearer tok-ana')
      .send({ disponible_cruza: true });
    expect(dispJoven.status).toBe(422);
    expect(dispJoven.body.error.codigo).toBe('RN-10');

    // Perro de 24 meses pasa RN-10/RN-11 y al editar raza reinicia a pendiente (RN-15)
    const petAdulto = await crearPerro({ token: 'tok-ana', meses: 24 });
    await request(app)
      .post(`/api/mascotas/${petAdulto.mascota_id}/fotos`)
      .set('Authorization', 'Bearer tok-ana')
      .attach('fotos', fakeImg, { filename: 'foto2.png', contentType: 'image/png' });
    await request(app)
      .post(`/api/mascotas/${petAdulto.mascota_id}/pedigri`)
      .set('Authorization', 'Bearer tok-ana')
      .field('numero_registro', 'FCM-2026-501')
      .field('entidad_emisora', 'FCM')
      .attach('archivo', fakePdf, { filename: 'ped2.pdf', contentType: 'application/pdf' });
    await request(app)
      .patch(`/api/admin/verificaciones/${petAdulto.mascota_id}`)
      .set('Authorization', 'Bearer tok-admin')
      .send({ estado: 'verificado' });

    const dispOk = await request(app)
      .patch(`/api/mascotas/${petAdulto.mascota_id}/disponibilidad`)
      .set('Authorization', 'Bearer tok-ana')
      .send({ disponible_cruza: true });
    expect(dispOk.status).toBe(200);
    expect(dispOk.body.disponible_cruza).toBe(true);

    const editRaza = await request(app)
      .patch(`/api/mascotas/${petAdulto.mascota_id}`)
      .set('Authorization', 'Bearer tok-ana')
      .send({ raza_id: 'labrador_retriever' });
    expect(editRaza.status).toBe(200);
    expect(editRaza.body.pedigri.estado).toBe('pendiente');
    expect(editRaza.body.disponible_cruza).toBe(false);
  });

  it('RN-09, RN-13: devuelve URLs firmadas para foto y pedigrí, y limita el acceso al dueño', async () => {
    const mascota = await crearPerro();
    const image = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const pdf = Buffer.from('%PDF-1.4\ntest\n%%EOF');

    const uploadPhoto = await request(app)
      .post(`/api/mascotas/${mascota.mascota_id}/fotos`)
      .set('Authorization', 'Bearer tok-ana')
      .attach('fotos', image, { filename: 'foto.png', contentType: 'image/png' });
    expect(uploadPhoto.status).toBe(200);

    const uploadPdf = await request(app)
      .post(`/api/mascotas/${mascota.mascota_id}/pedigri`)
      .set('Authorization', 'Bearer tok-ana')
      .field('numero_registro', 'FCM-2026-901')
      .field('entidad_emisora', 'FCM')
      .attach('archivo', pdf, { filename: 'pedigri.pdf', contentType: 'application/pdf' });
    expect(uploadPdf.status).toBe(200);

    const detalle = await request(app)
      .get(`/api/mascotas/${mascota.mascota_id}`)
      .set('Authorization', 'Bearer tok-ana');
    expect(detalle.status).toBe(200);
    expect(detalle.body.fotos[0].url).toContain('https://signed.mock/');

    const misMascotas = await request(app)
      .get('/api/mascotas/mias')
      .set('Authorization', 'Bearer tok-ana');
    expect(misMascotas.status).toBe(200);
    expect(misMascotas.body[0].fotos[0].url).toContain('https://signed.mock/');

    const pdfUrl = await request(app)
      .get(`/api/mascotas/${mascota.mascota_id}/pedigri/url`)
      .set('Authorization', 'Bearer tok-ana');
    expect(pdfUrl.status).toBe(200);
    expect(pdfUrl.body.url).toContain('https://signed.mock/');
    expect(pdfUrl.body.contentType).toBe('application/pdf');

    const denied = await request(app)
      .get(`/api/mascotas/${mascota.mascota_id}/pedigri/url`)
      .set('Authorization', 'Bearer tok-luis');
    expect(denied.status).toBe(404);
  });

  it('RN-09, RN-13: acepta certificado JPG y devuelve su tipo para mostrar la imagen', async () => {
    const mascota = await crearPerro();
    const jpg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAEFAqf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/AY//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/AY//2Q==', 'base64');
    const uploaded = await request(app)
      .post(`/api/mascotas/${mascota.mascota_id}/pedigri`)
      .set('Authorization', 'Bearer tok-ana')
      .field('numero_registro', 'FCM-2026-911')
      .field('entidad_emisora', 'FCM')
      .attach('archivo', jpg, { filename: 'pedigri.jpg', contentType: 'image/jpeg' });

    expect(uploaded.status).toBe(200);
    expect(uploaded.body.pedigri.estado).toBe('pendiente');

    const url = await request(app)
      .get(`/api/mascotas/${mascota.mascota_id}/pedigri/url`)
      .set('Authorization', 'Bearer tok-ana');
    expect(url.status).toBe(200);
    expect(url.body.contentType).toBe('image/jpeg');
  });

  it('RN-09: rechaza una foto que rebasa 5 MB con un error de tamaño claro', async () => {
    const mascota = await crearPerro();
    const oversizedPng = Buffer.alloc(5 * 1024 * 1024 + 1);
    oversizedPng.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const response = await request(app)
      .post(`/api/mascotas/${mascota.mascota_id}/fotos`)
      .set('Authorization', 'Bearer tok-ana')
      .attach('fotos', oversizedPng, { filename: 'grande.png', contentType: 'image/png' });

    expect(response.status).toBe(413);
    expect(response.body.error.codigo).toBe('ARCHIVO_DEMASIADO_GRANDE');
  });

  it('RN-09, RN-13: rechaza contenido que no corresponde con el MIME declarado', async () => {
    const mascota = await crearPerro();
    const fakeImage = await request(app)
      .post(`/api/mascotas/${mascota.mascota_id}/fotos`)
      .set('Authorization', 'Bearer tok-ana')
      .attach('fotos', Buffer.from('esto no es PNG'), { filename: 'foto.png', contentType: 'image/png' });
    expect(fakeImage.status).toBe(400);

    const fakePdf = await request(app)
      .post(`/api/mascotas/${mascota.mascota_id}/pedigri`)
      .set('Authorization', 'Bearer tok-ana')
      .field('numero_registro', 'FCM-2026-902')
      .field('entidad_emisora', 'FCM')
      .attach('archivo', Buffer.from('esto no es PDF'), { filename: 'pedigri.pdf', contentType: 'application/pdf' });
    expect(fakePdf.status).toBe(400);

    const fakeJpg = await request(app)
      .post(`/api/mascotas/${mascota.mascota_id}/pedigri`)
      .set('Authorization', 'Bearer tok-ana')
      .field('numero_registro', 'FCM-2026-912')
      .field('entidad_emisora', 'FCM')
      .attach('archivo', Buffer.from([0xff, 0xd8, 0xff, 0xd9]), { filename: 'pedigri.jpg', contentType: 'image/jpeg' });
    expect(fakeJpg.status).toBe(400);
  });

  it('RN-09: limita el certificado PDF a 10 MB', async () => {
    const mascota = await crearPerro();
    const oversizedPdf = Buffer.alloc(10 * 1024 * 1024 + 1);
    Buffer.from('%PDF-1.4').copy(oversizedPdf);
    const response = await request(app)
      .post(`/api/mascotas/${mascota.mascota_id}/pedigri`)
      .set('Authorization', 'Bearer tok-ana')
      .field('numero_registro', 'FCM-2026-903')
      .field('entidad_emisora', 'FCM')
      .attach('archivo', oversizedPdf, { filename: 'grande.pdf', contentType: 'application/pdf' });

    expect(response.status).toBe(413);
    expect(response.body.error.codigo).toBe('ARCHIVO_DEMASIADO_GRANDE');
  });

  it('RN-12: DELETE realiza borrado lógico y bloquea si tiene match activo', async () => {
    const pet = await crearPerro({ token: 'tok-ana' });
    mockDb.seed('matches', `${pet.mascota_id}_otra`, {
      match_id: `${pet.mascota_id}_otra`,
      participantes_duenos: ['uid_ana', 'uid_luis'],
      mascotas_involucradas: { macho_id: pet.mascota_id, hembra_id: 'otra' },
      estado: 'like_enviado',
      eliminado: false,
    });

    const blocked = await request(app)
      .delete(`/api/mascotas/${pet.mascota_id}`)
      .set('Authorization', 'Bearer tok-ana');
    expect(blocked.status).toBe(409);

    mockDb.seed('matches', `${pet.mascota_id}_otra`, {
      match_id: `${pet.mascota_id}_otra`,
      participantes_duenos: ['uid_ana', 'uid_luis'],
      mascotas_involucradas: { macho_id: pet.mascota_id, hembra_id: 'otra' },
      estado: 'rechazado',
      eliminado: false,
    });

    const ok = await request(app)
      .delete(`/api/mascotas/${pet.mascota_id}`)
      .set('Authorization', 'Bearer tok-ana');
    expect(ok.status).toBe(200);
    expect(ok.body.eliminado).toBe(true);
  });
});
