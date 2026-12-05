import { CIUDADES, RAZAS_INICIALES } from './catalogos.js';

const NOMBRES = [
  'Max', 'Kira', 'Bruno', 'Luna', 'Toby', 'Nala', 'Rocky', 'Maya', 'Coco', 'Milo',
  'Lola', 'Simba', 'Canela', 'Bongo', 'Moka', 'Dante', 'Frida', 'Rocco', 'Oliva', 'Tango',
];

const RESPONSABLES = [
  ['Ana', 'López'], ['Luis', 'García'], ['María', 'Torres'], ['Carlos', 'Ruiz'],
  ['Sofía', 'Medina'], ['Daniel', 'Acosta'], ['Laura', 'Vega'], ['Iván', 'López'],
  ['Elena', 'Soto'], ['Jorge', 'Castro'], ['Paola', 'Núñez'], ['Mateo', 'Duarte'],
];

const FOTOS = [
  'photo-1552053831-71594a27632d', 'photo-1633722715463-d30f4f325e24',
  'photo-1517849845537-4d257902454a', 'photo-1591769225440-811ad7d6eab2',
  'photo-1589941013453-ec89f33b5e95', 'photo-1605568427561-40dd23c2acea',
  'photo-1583337130417-3346a1be5dee', 'photo-1505628346881-b72b27e84530',
];

function duenoDe(razaIndex, lado) {
  if (razaIndex === 15) {
    return lado === 'a'
      ? { uid: 'uid_ana', nombre: 'Ana López', email: 'ana@woofly.test' }
      : { uid: 'uid_luis', nombre: 'Luis García', email: 'luis@woofly.test' };
  }
  const indice = razaIndex * 2 + (lado === 'b' ? 1 : 0);
  const [nombre, apellido] = RESPONSABLES[indice % RESPONSABLES.length];
  const idRaza = RAZAS_INICIALES[razaIndex].raza_id;
  const sufijo = lado === 'a' ? 'a' : 'b';
  const uid = `uid_demo_${idRaza}_${sufijo}`;
  return {
    uid,
    nombre: `${nombre} ${apellido} · ${idRaza.replaceAll('_', ' ')}`,
    email: `${uid}@woofly.test`,
  };
}

export function crearPerrosDemo() {
  const sexos = ['macho', 'hembra', 'macho', 'hembra', 'macho'];
  const duenos = ['a', 'b', 'b', 'a', 'b'];

  return RAZAS_INICIALES.flatMap((raza, razaIndex) =>
    Array.from({ length: 5 }, (_, slot) => {
      const dueno = duenoDe(razaIndex, duenos[slot]);
      const id = razaIndex === 15 && slot === 0
        ? 'pet_max'
        : razaIndex === 15 && slot === 1
          ? 'pet_kira'
          : `demo_${raza.raza_id}_${slot + 1}`;
      const tienePedigri = slot !== 3;
      const estadoPedigri = slot === 2 ? 'pendiente' : slot === 3 ? 'sin_documento' : 'verificado';
      const tieneFoto = slot !== 3;
      const vacunado = slot !== 4;
      const ciudad = CIUDADES[(razaIndex * 3 + slot) % CIUDADES.length];
      const photoId = FOTOS[(razaIndex + slot) % FOTOS.length];
      const foto = tieneFoto
        ? `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=1000&q=85`
        : '';
      const registro = tienePedigri ? `DEMO-${String(razaIndex + 1).padStart(2, '0')}-${slot + 1}` : '';
      const healthy = vacunado && slot !== 4;

      return {
        id,
        name: razaIndex === 15 && slot === 0 ? 'Max' : razaIndex === 15 && slot === 1 ? 'Kira' : `${NOMBRES[(razaIndex * 5 + slot) % NOMBRES.length]} ${raza.nombre.split(' ')[0]}`,
        sex: sexos[slot],
        breedId: raza.raza_id,
        breed: raza.nombre,
        ownerId: dueno.uid,
        owner: dueno.nombre,
        ownerEmail: dueno.email,
        city: ciudad.ciudad,
        photo: foto,
        hasPhoto: tieneFoto,
        hasPedigree: tienePedigri,
        pedigreeStatus: estadoPedigri,
        vaccinated: vacunado,
        healthy,
        available: slot < 2,
        age: 3 + (razaIndex + slot) % 3,
        birthDate: `2022-0${(razaIndex % 8) + 1}-15`,
        bio: slot === 2
          ? 'Certificado recibido; pendiente de revisión administrativa.'
          : slot === 3
            ? 'Perfil de prueba sin certificado ni fotografía.'
            : slot === 4
              ? 'Perfil de prueba con revisión de salud pendiente.'
              : `Temperamento equilibrado. Perfil ficticio de ${raza.nombre} para pruebas locales.`,
        registration: registro,
        health: {
          vacunas: vacunado ? [{ nombre: 'Rabia', fecha: '2026-09-10' }] : [],
          desparasitado: vacunado,
          ultima_revision: vacunado ? '2026-10-01' : '2024-01-01',
        },
        slot,
        razaIndex,
        cityData: ciudad,
      };
    })
  );
}

export function crearUsuariosDuenoDemo() {
  const perros = crearPerrosDemo();
  const mapa = new Map();
  perros.forEach((perro) => {
    if (!mapa.has(perro.ownerId)) {
      mapa.set(perro.ownerId, {
        uid: perro.ownerId,
        nombre: perro.owner,
        email: perro.ownerEmail,
        ubicacion: perro.cityData,
        mascotas: 0,
      });
    }
    mapa.get(perro.ownerId).mascotas += 1;
  });
  return [...mapa.values()];
}

export const DEMO_PERRITOS_POR_RAZA = RAZAS_INICIALES.length * 5;
