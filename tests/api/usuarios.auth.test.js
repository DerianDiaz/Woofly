import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../../server/app.js';
import { createInMemoryFirestore } from '../../server/lib/demoStore.js';
import { setTestFirebaseAdapters } from '../../server/lib/firebaseAdmin.js';

describe('Usuarios y Autenticación (RN-01..RN-06)', () => {
  let mockDb;
  let tokenMap;
  let setCustomClaimsMock;

  beforeEach(() => {
    mockDb = createInMemoryFirestore();
    tokenMap = new Map();
    setCustomClaimsMock = vi.fn().mockResolvedValue(undefined);

    tokenMap.set('tok-ana', { uid: 'uid_ana', email: 'ana@woofly.test', email_verified: true });
    tokenMap.set('tok-vet', { uid: 'uid_vet', email: 'vet@woofly.test', email_verified: true });
    tokenMap.set('tok-unverified', {
      uid: 'uid_unver',
      email: 'no@woofly.test',
      email_verified: false,
    });
    tokenMap.set('tok-susp', { uid: 'uid_susp', email: 'susp@woofly.test', email_verified: true });

    mockDb.seed('usuarios', 'uid_susp', {
      uid: 'uid_susp',
      nombre: 'Suspendido',
      email: 'susp@woofly.test',
      telefono: '6670000000',
      rol: 'usuario',
      estado: 'suspendido',
      eliminado: false,
    });

    setTestFirebaseAdapters({
      db: mockDb,
      auth: {
        verifyIdToken: async (token) => {
          const decoded = tokenMap.get(token);
          if (!decoded) throw new Error('Token inválido');
          return decoded;
        },
        setCustomUserClaims: setCustomClaimsMock,
      },
    });
  });

  it('Sin token en ruta protegida responde 401', async () => {
    const res = await request(app).get('/api/usuarios/me');
    expect(res.status).toBe(401);
    expect(res.body.error.codigo).toBe('AUTH');
  });

  it('RN-03: Rechaza con 400 si el cliente envía rol: "admin" al registrarse', async () => {
    const res = await request(app)
      .post('/api/usuarios/me')
      .set('Authorization', 'Bearer tok-ana')
      .send({
        nombre: 'Ana López',
        telefono: '6731234567',
        rol: 'admin',
        ubicacion: { ciudad: 'Guamúchil', estado: 'Sinaloa', pais: 'MX', lat: 25.462, lng: -108.087 },
      });

    expect(res.status).toBe(400);
    expect(res.body.error.codigo).toBe('VALIDACION');
  });

  it('RN-02 y RN-05: Crea perfil dueño con rol "usuario" y geohash calculado', async () => {
    const res = await request(app)
      .post('/api/usuarios/me')
      .set('Authorization', 'Bearer tok-ana')
      .send({
        nombre: 'Ana López',
        telefono: '6731234567',
        ubicacion: { ciudad: 'Guamúchil', estado: 'Sinaloa', pais: 'MX', lat: 25.462, lng: -108.087 },
      });

    expect(res.status).toBe(201);
    expect(res.body.rol).toBe('usuario');
    expect(res.body.estado).toBe('activo');
    expect(res.body.ubicacion.geohash).toBeTruthy();
    expect(setCustomClaimsMock).toHaveBeenCalledWith('uid_ana', { rol: 'usuario' });
  });

  it('RN-04: Cuenta suspendida recibe 403 al consultar perfil', async () => {
    const res = await request(app)
      .get('/api/usuarios/me')
      .set('Authorization', 'Bearer tok-susp');
    expect(res.status).toBe(403);
    expect(res.body.error.codigo).toBe('RN-04');
  });

  it('RN-01 y RN-06: Cuenta sin correo verificado puede operar y perfil-publico oculta teléfono y correo', async () => {
    const created = await request(app)
      .post('/api/usuarios/me')
      .set('Authorization', 'Bearer tok-unverified')
      .send({
        nombre: 'No Verificado',
        telefono: '6731234567',
        ubicacion: { ciudad: 'Guamúchil', estado: 'Sinaloa', pais: 'MX', lat: 25.462, lng: -108.087 },
      });
    expect(created.status).toBe(201);

    const updated = await request(app)
      .patch('/api/usuarios/me')
      .set('Authorization', 'Bearer tok-unverified')
      .send({ nombre: 'Intento' });
    expect(updated.status).toBe(200);
    expect(updated.body.nombre).toBe('Intento');

    const pub = await request(app)
      .get('/api/usuarios/uid_ana/perfil-publico')
      .set('Authorization', 'Bearer tok-ana');
    expect(pub.status).toBe(200);
    expect(pub.body.nombre).toBe('Ana López');
    expect(pub.body.telefono).toBeUndefined();
    expect(pub.body.email).toBeUndefined();
  });
});
