import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../server/app.js';
import { createInMemoryFirestore } from '../../server/lib/demoStore.js';
import { setTestFirebaseAdapters } from '../../server/lib/firebaseAdmin.js';

describe('Administración de cuentas (RN-02, RN-31)', () => {
  let db;

  beforeEach(() => {
    db = createInMemoryFirestore();
    db.seed('usuarios', 'uid_admin', {
      uid: 'uid_admin', nombre: 'Administración', email: 'admin@woofly.test',
      tipo_cuenta: 'dueno', rol: 'admin', estado: 'activo', creado_en: '2026-12-01', eliminado: false,
    });
    db.seed('usuarios', 'uid_owner', {
      uid: 'uid_owner', nombre: 'Ana López', email: 'ana@woofly.test',
      tipo_cuenta: 'dueno', rol: 'usuario', estado: 'activo',
      creado_en: '2026-12-01', eliminado: false,
    });
    setTestFirebaseAdapters({
      db,
      auth: {
        verifyIdToken: async (token) => {
          const uid = { admin: 'uid_admin', vet: 'uid_vet', owner: 'uid_owner' }[token];
          if (!uid) throw new Error('Token inválido');
          return { uid, email_verified: true };
        },
      },
    });
  });

  it('permite listar usuarios solo a administración', async () => {
    const denied = await request(app).get('/api/admin/usuarios').set('Authorization', 'Bearer owner');
    expect(denied.status).toBe(403);

    const response = await request(app).get('/api/admin/usuarios').set('Authorization', 'Bearer admin');
    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
  });

});
