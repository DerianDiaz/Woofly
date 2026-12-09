import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../server/app.js';
import { createInMemoryFirestore } from '../../server/lib/demoStore.js';
import { setTestFirebaseAdapters } from '../../server/lib/firebaseAdmin.js';

describe('Permisos de estadísticas (RN-33)', () => {
  let db;

  beforeEach(() => {
    db = createInMemoryFirestore();
    db.seed('usuarios', 'uid_user', { uid: 'uid_user', rol: 'usuario', estado: 'activo' });
    db.seed('usuarios', 'uid_admin', { uid: 'uid_admin', rol: 'admin', estado: 'activo' });
    db.seed('estadisticas', 'global', {
      solicitudes_enviadas: 12,
      matches_confirmados: 5,
      cruzas_realizadas: 2,
      mascotas_verificadas: 8,
      mascotas_pendientes: 3,
    });
    db.seed('estadisticas_ciudad', 'culiacan', {
      ciudad: 'Culiacán', solicitudes_enviadas: 8, matches_confirmados: 4,
    });
    setTestFirebaseAdapters({
      db,
      auth: {
        verifyIdToken: async (token) => {
          const uid = { user: 'uid_user', admin: 'uid_admin' }[token];
          if (!uid) throw new Error('Token inválido');
          return { uid, email_verified: true };
        },
      },
    });
  });

  it('niega a usuario las estadísticas internas y se las permite a admin', async () => {
    const usuario = await request(app)
      .get('/api/estadisticas')
      .set('Authorization', 'Bearer user');
    const admin = await request(app)
      .get('/api/estadisticas')
      .set('Authorization', 'Bearer admin');

    expect(usuario.status).toBe(403);
    expect(admin.status).toBe(200);
    expect(admin.body.totales.mascotas_pendientes).toBe(3);
    expect(admin.body.ciudades[0].tasa_match).toBe(50);
  });

  it('publica solo los totales resumidos de la landing', async () => {
    const response = await request(app).get('/api/estadisticas/publicas');

    expect(response.status).toBe(200);
    expect(response.body.totales).toEqual({
      solicitudes_enviadas: 12,
      matches_confirmados: 5,
      cruzas_realizadas: 2,
    });
    expect(response.body).not.toHaveProperty('ciudades');
    expect(response.body.totales).not.toHaveProperty('mascotas_pendientes');
  });
});
