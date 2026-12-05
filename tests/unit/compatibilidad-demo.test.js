import { describe, expect, it } from 'vitest';
import { evaluarCompatibilidadDemo } from '../../shared/compatibilidadDemo.js';

describe('validación de compatibilidad al proponer un match', () => {
  const propio = { raza_id: 'golden_retriever', sexo: 'macho' };

  it('permite enviar interés por la misma raza y sexo opuesto', () => {
    expect(evaluarCompatibilidadDemo(propio, { breedId: 'golden_retriever', sex: 'hembra' })).toEqual({ compatible: true, motivo: '' });
  });

  it('rechaza una raza diferente aunque el perfil aparezca en Explorar', () => {
    const resultado = evaluarCompatibilidadDemo(propio, { breedId: 'labrador_retriever', sex: 'hembra' });
    expect(resultado.compatible).toBe(false);
    expect(resultado.motivo).toMatch(/misma raza/);
  });

  it('rechaza mascotas del mismo sexo', () => {
    expect(evaluarCompatibilidadDemo(propio, { breedId: 'golden_retriever', sex: 'macho' }).compatible).toBe(false);
  });
});
