import { afterEach, describe, expect, it } from 'vitest';

const originalDemoSetting = process.env.DEMO_LOCAL;

afterEach(() => {
  if (originalDemoSetting === undefined) delete process.env.DEMO_LOCAL;
  else process.env.DEMO_LOCAL = originalDemoSetting;
});

describe('Almacenamiento privado en modo demo local', () => {
  it('guarda el archivo en memoria y devuelve una URL local resoluble', async () => {
    process.env.DEMO_LOCAL = 'true';
    const { subirArchivoPrivado, generarUrlFirmada } = await import('../../server/lib/supabaseStorage.js');
    const { uploadedBuffers } = await import('../../server/lib/demoStore.js');
    const buffer = Buffer.from('%PDF-1.4\ndemo\n%%EOF');

    const subida = await subirArchivoPrivado({ buffer, ruta: 'privado/prueba.pdf', contentType: 'application/pdf' });
    const url = await generarUrlFirmada(subida.ruta);

    expect(url).toBe(`/api/demo/uploads/${subida.ruta}`);
    expect(uploadedBuffers.get(subida.ruta).buffer.equals(buffer)).toBe(true);
    expect(uploadedBuffers.get(subida.ruta).contentType).toBe('application/pdf');
    uploadedBuffers.delete(subida.ruta);
  });
});
