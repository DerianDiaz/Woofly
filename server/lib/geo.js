import { distanceBetween, geohashForLocation } from 'geofire-common';

export function calcularGeohash(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') return '';
  return geohashForLocation([lat, lng]);
}

export function calcularDistanciaKm(lat1, lng1, lat2, lng2) {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number'
  ) {
    return null;
  }
  return Math.round(distanceBetween([lat1, lng1], [lat2, lng2]));
}
