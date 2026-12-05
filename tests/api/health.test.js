import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../server/app.js';

describe('API Health y contrato de errores', () => {
  it('GET /api/health responde 200 con estado saludable', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.servicio).toBe('woofly-api');
  });

  it('Ruta inexistente devuelve 404 con formato estándar { error: { codigo, mensaje } }', async () => {
    const res = await request(app).get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
    expect(res.body.error.codigo).toBe('NO_ENCONTRADO');
    expect(typeof res.body.error.mensaje).toBe('string');
  });
});
