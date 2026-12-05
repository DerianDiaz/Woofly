import { describe, expect, it } from 'vitest';
import { CIUDADES, RAZAS_INICIALES } from '../../shared/catalogos.js';

describe('Catálogos Woofly', () => {
  it('incluye las 20 cabeceras municipales de Sinaloa con coordenadas válidas y únicas', () => {
    expect(CIUDADES).toHaveLength(20);
    expect(new Set(CIUDADES.map(({ ciudad }) => ciudad)).size).toBe(CIUDADES.length);
    for (const ciudad of CIUDADES) {
      expect(ciudad.estado).toBe('Sinaloa');
      expect(ciudad.pais).toBe('MX');
      expect(ciudad.lat).toBeGreaterThanOrEqual(22.4);
      expect(ciudad.lat).toBeLessThanOrEqual(27.1);
      expect(ciudad.lng).toBeGreaterThanOrEqual(-109.5);
      expect(ciudad.lng).toBeLessThanOrEqual(-105.3);
    }
  });

  it('ofrece más de 30 razas activas con identificadores únicos', () => {
    expect(RAZAS_INICIALES.length).toBeGreaterThanOrEqual(30);
    expect(new Set(RAZAS_INICIALES.map(({ raza_id }) => raza_id)).size).toBe(RAZAS_INICIALES.length);
    expect(RAZAS_INICIALES.every(({ activo, grupo, nombre, tamano }) => activo && grupo && nombre && tamano)).toBe(true);
  });
});
