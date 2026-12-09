import { agregarUrlsFotos, calcularEdadMeses } from './mascotasService.js';

/** Candidatos visibles según RN-17; el UID propio y datos privados nunca se devuelven. */
export async function listarCandidatosExplorar(db, uid, { raza_id, limit = 30 } = {}) {
  let query = db
    .collection('mascotas')
    .where('eliminado', '==', false)
    .where('disponible_cruza', '==', true)
    .where('pedigri.estado', '==', 'verificado')
    .orderBy('creado_en', 'desc')
    .limit(limit);

  if (raza_id) query = query.where('raza_id', '==', raza_id);

  const snap = await query.get();
  const candidatos = snap.docs
    .map((doc) => ({ mascota_id: doc.id, ...doc.data() }))
    .filter((mascota) => mascota.dueno_id !== uid);

  const duenoIds = [...new Set(candidatos.map((mascota) => mascota.dueno_id).filter(Boolean))];
  const duenos = await Promise.all(
    duenoIds.map(async (duenoId) => {
      const userSnap = await db.collection('usuarios').doc(duenoId).get();
      return [duenoId, userSnap.exists ? userSnap.data() : null];
    })
  );
  const duenosActivos = new Map(
    duenos.filter(([, dueno]) => dueno?.estado === 'activo' && dueno.eliminado !== true)
  );

  return Promise.all(
    candidatos
      .filter((mascota) => duenosActivos.has(mascota.dueno_id))
      .map(async (mascota) => {
        const dueno = duenosActivos.get(mascota.dueno_id);
        const fotos = await agregarUrlsFotos(mascota.fotos || []);
        return {
          mascota_id: mascota.mascota_id,
          nombre: mascota.nombre,
          raza_id: mascota.raza_id,
          raza_nombre: mascota.raza_nombre,
          sexo: mascota.sexo,
          edad_meses: calcularEdadMeses(mascota.fecha_nacimiento),
          descripcion: mascota.descripcion || '',
          ciudad: mascota.ciudad || dueno.ubicacion?.ciudad || '',
          fotos: fotos.map(({ url, principal }) => ({ url, principal: principal === true })),
          pedigri: {
            estado: mascota.pedigri?.estado || 'verificado',
            numero_registro: mascota.pedigri?.numero_registro || '',
            entidad_emisora: mascota.pedigri?.entidad_emisora || '',
            padre_registro: mascota.pedigri?.padre_registro || '',
            madre_registro: mascota.pedigri?.madre_registro || '',
          },
          salud: mascota.salud || null,
          disponible_cruza: true,
          dueno_nombre: mascota.dueno_nombre || dueno.nombre || 'Responsable Woofly',
          dueno_reputacion: dueno.reputacion?.total >= 3 ? dueno.reputacion : { promedio: null, total: 0 },
        };
      })
  );
}
