import { crearPerrosDemo, crearUsuariosDuenoDemo } from '../../shared/demoPerros.js';
import { calcularGeohash } from './geo.js';
import { uploadedBuffers } from './demoStore.js';

function pdfSafe(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7e]/g, '?')
    .replaceAll('\\', '\\\\')
    .replaceAll('(', '\\(')
    .replaceAll(')', '\\)');
}

function crearCertificadoDemo(perro) {
  const lineas = [
    'PEDIGRI DE DEMOSTRACION',
    'SIN VALIDEZ OFICIAL - DATOS FICTICIOS',
    `Nombre: ${perro.name}`,
    `Raza: ${perro.breed}`,
    `Sexo: ${perro.sex}`,
    `Folio de prueba: ${perro.registration}`,
    `Localidad: ${perro.city}, Sinaloa`,
    'Este archivo solo sirve para probar la interfaz de Woofly.',
  ];
  let texto = 'BT\n/F1 19 Tf\n58 740 Td\n';
  lineas.forEach((linea, index) => {
    if (index === 1) texto += '/F1 12 Tf\n';
    if (index > 1) texto += '0 -34 Td\n';
    texto += `(${pdfSafe(linea)}) Tj\n`;
  });
  texto += 'ET\n';

  const objetos = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${Buffer.byteLength(texto, 'ascii')} >>\nstream\n${texto}endstream\nendobj\n`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objetos.forEach((objeto) => {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += objeto;
  });
  const xrefOffset = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, 'ascii');
}

export function seedMascotasDemo(db, now) {
  const perros = crearPerrosDemo();
  const duenos = crearUsuariosDuenoDemo();

  duenos.forEach((dueno, index) => {
    const ciudad = dueno.ubicacion;
    const perfil = {
      uid: dueno.uid,
      nombre: dueno.nombre,
      email: dueno.email,
      telefono: `667${String(1000000 + index).slice(-7)}`,
      rol: 'usuario',
      estado: 'activo',
      ubicacion: {
        ciudad: ciudad.ciudad,
        estado: ciudad.estado,
        pais: ciudad.pais,
        lat: ciudad.lat,
        lng: ciudad.lng,
        geohash: calcularGeohash(ciudad.lat, ciudad.lng),
      },
      reputacion: { promedio: 4.7, total: 3 },
      contadores: { mascotas_activas: dueno.mascotas, solicitudes_hoy: 0, fecha: now.slice(0, 10) },
      eliminado: false,
      creado_en: now,
      actualizado_en: now,
    };
    if (dueno.uid === 'uid_luis') perfil.perfil_criador = true;
    db.seed('usuarios', dueno.uid, perfil);
  });

  perros.forEach((perro, index) => {
    const { lat, lng } = perro.cityData;
    const rutaCertificado = perro.hasPedigree ? `demo-cert-${perro.id}` : null;
    if (rutaCertificado) {
      uploadedBuffers.set(rutaCertificado, {
        buffer: crearCertificadoDemo(perro),
        contentType: 'application/pdf',
        nombre: `${perro.id}.pdf`,
      });
    }

    const mascota = {
      mascota_id: perro.id,
      dueno_id: perro.ownerId,
      dueno_nombre: perro.owner,
      raza_id: perro.breedId,
      raza_nombre: perro.breed,
      nombre: perro.name,
      sexo: perro.sex,
      fecha_nacimiento: perro.birthDate,
      descripcion: perro.bio,
      premios: [],
      atributos_extra: { perfil_demo: 'ficticio' },
      disponible_cruza: perro.available,
      ciudad: perro.city,
      geohash: calcularGeohash(lat, lng),
      pedigri: {
        numero_registro: perro.registration,
        entidad_emisora: perro.hasPedigree ? 'DEMO' : '',
        estado: perro.pedigreeStatus,
        padre_registro: '',
        madre_registro: '',
        ...(rutaCertificado ? { ruta_certificado: rutaCertificado } : {}),
        verificado_por: perro.pedigreeStatus === 'verificado' ? 'uid_admin' : null,
        verificado_en: perro.pedigreeStatus === 'verificado' ? now : null,
        motivo_rechazo: null,
      },
      salud: perro.health,
      fotos: perro.hasPhoto ? [{ ruta: perro.photo, url: perro.photo, principal: true }] : [],
      eliminado: false,
      creado_en: now,
      actualizado_en: new Date(Date.parse(now) + index).toISOString(),
    };
    db.seed('mascotas', perro.id, mascota);

    if (perro.hasPedigree) {
      db.seed('registros_pedigri', perro.registration, {
        numero_normalizado: perro.registration,
        mascota_id: perro.id,
        dueno_id: perro.ownerId,
      });
    }
  });

  return { duenos: duenos.length, perros: perros.length };
}
