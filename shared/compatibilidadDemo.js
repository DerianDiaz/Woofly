export function evaluarCompatibilidadDemo(perroPropio, candidato) {
  if (!perroPropio || !candidato) return { compatible: false, motivo: 'Selecciona las dos mascotas.' };
  if (perroPropio.raza_id !== candidato.breedId) {
    return { compatible: false, motivo: 'Debe ser de la misma raza para enviar la solicitud.' };
  }
  if (perroPropio.sexo === candidato.sex) {
    return { compatible: false, motivo: 'Se requiere una pareja de sexo opuesto.' };
  }
  return { compatible: true, motivo: '' };
}
