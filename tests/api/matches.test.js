import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../server/app.js';
import { createInMemoryFirestore } from '../../server/lib/demoStore.js';
import { setTestFirebaseAdapters } from '../../server/lib/firebaseAdmin.js';

describe('Privacidad y permisos de matches (RN-06, RN-22)', () => {
  let db;

  beforeEach(() => {
    db = createInMemoryFirestore();
    db.seed('usuarios', 'uid_ana', {
      uid: 'uid_ana', nombre: 'Ana', email: 'ana@example.test', telefono: '6671234567',
      rol: 'usuario', estado: 'activo', ubicacion: { ciudad: 'Culiacán' }, eliminado: false,
    });
    db.seed('usuarios', 'uid_luis', {
      uid: 'uid_luis', nombre: 'Luis', email: 'luis@example.test', telefono: '6677654321',
      rol: 'usuario', estado: 'activo', ubicacion: { ciudad: 'Guamúchil' }, eliminado: false,
    });
    db.seed('usuarios', 'uid_otro', {
      uid: 'uid_otro', nombre: 'Otra persona', rol: 'usuario', estado: 'activo', eliminado: false,
    });
    db.seed('usuarios', 'uid_admin', {
      uid: 'uid_admin', nombre: 'Admin', rol: 'admin', estado: 'activo', eliminado: false,
    });
    db.seed('mascotas', 'perro_a', { mascota_id: 'perro_a', nombre: 'Luna' });
    db.seed('mascotas', 'perro_b', { mascota_id: 'perro_b', nombre: 'Max' });

    for (const estado of ['like_enviado', 'match_confirmado']) {
      db.seed('matches', `match_${estado}`, {
        estado,
        emisor_id: 'uid_ana',
        receptor_id: 'uid_luis',
        participantes_duenos: ['uid_ana', 'uid_luis'],
        mascotas_involucradas: { macho_id: 'perro_a', hembra_id: 'perro_b' },
        resumen: { macho_nombre: 'Luna', hembra_nombre: 'Max' },
        creado_en: '2026-12-01T00:00:00.000Z',
        actualizado_en: '2026-12-01T00:00:00.000Z',
        eliminado: false,
      });
    }

    setTestFirebaseAdapters({
      db,
      auth: {
        verifyIdToken: async (token) => {
          const uid = {
            ana: 'uid_ana',
            luis: 'uid_luis',
            otro: 'uid_otro',
            admin: 'uid_admin',
          }[token];
          if (!uid) throw new Error('Token inválido');
          return { uid, email_verified: true };
        },
      },
    });
  });

  it('oculta email y teléfono mientras la solicitud no se confirma', async () => {
    const response = await request(app)
      .get('/api/matches/match_like_enviado')
      .set('Authorization', 'Bearer ana');

    expect(response.status).toBe(200);
    expect(response.body.contraparte).not.toHaveProperty('email');
    expect(response.body.contraparte).not.toHaveProperty('telefono');
  });

  it('muestra datos de contacto solo a participantes después de confirmar', async () => {
    const response = await request(app)
      .get('/api/matches/match_match_confirmado')
      .set('Authorization', 'Bearer ana');

    expect(response.status).toBe(200);
    expect(response.body.contraparte.email).toBe('luis@example.test');
    expect(response.body.contraparte.telefono).toBe('6677654321');
  });

  it('devuelve 404 a quien no participa y 401 sin sesión', async () => {
    const ajeno = await request(app)
      .get('/api/matches/match_match_confirmado')
      .set('Authorization', 'Bearer otro');
    const anonimo = await request(app).get('/api/matches/match_match_confirmado');

    expect(ajeno.status).toBe(404);
    expect(anonimo.status).toBe(401);
  });

  it('deniega el módulo de matches al administrador (403)', async () => {
    const response = await request(app)
      .get('/api/matches')
      .set('Authorization', 'Bearer admin');

    expect(response.status).toBe(403);
  });
});
