import { describe, expect, it } from 'vitest';
import { crearPerrosDemo, crearUsuariosDuenoDemo } from '../../shared/demoPerros.js';
import { getDemoDb, uploadedBuffers } from '../../server/lib/demoStore.js';

describe('catálogo de perfiles ficticios para modo local', () => {
  it('crea cinco perros por raza y responsables separados para probar compatibilidad', () => {
    const perros = crearPerrosDemo();
    const duenos = crearUsuariosDuenoDemo();
    const porRaza = new Map();
    perros.forEach((perro) => porRaza.set(perro.breedId, (porRaza.get(perro.breedId) || 0) + 1));

    expect(perros).toHaveLength(160);
    expect(new Set(porRaza.values())).toEqual(new Set([5]));
    expect(duenos.length).toBeGreaterThanOrEqual(60);
    expect(perros.filter((perro) => perro.available)).toHaveLength(64);
    expect(perros.filter((perro) => !perro.hasPedigree)).toHaveLength(32);
    expect(perros.filter((perro) => !perro.vaccinated)).toHaveLength(32);
    expect(perros.filter((perro) => !perro.hasPhoto)).toHaveLength(32);
  });

  it('carga los perfiles y certificados de demostración en el almacén local', async () => {
    const db = getDemoDb();
    const [perros, usuarios] = await Promise.all([
      db.collection('mascotas').get(),
      db.collection('usuarios').get(),
    ]);
    const pdf = uploadedBuffers.get('demo-cert-pet_max');

    expect(perros.size).toBe(160);
    expect(usuarios.size).toBeGreaterThanOrEqual(65);
    expect(pdf.contentType).toBe('application/pdf');
    expect(pdf.buffer.toString('ascii')).toContain('SIN VALIDEZ OFICIAL');
    expect(pdf.buffer.subarray(0, 8).toString('ascii')).toBe('%PDF-1.4');
  });
});
