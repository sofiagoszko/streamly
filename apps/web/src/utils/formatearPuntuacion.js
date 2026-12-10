export const ESCALA_PUNTUACION = '/10';

export function formatearValorPuntuacion(puntuacion, decimales = 1) {
  return puntuacion === null || puntuacion === undefined ? null : puntuacion.toFixed(decimales);
}

export function formatearPuntuacion(puntuacion) {
  const valor = formatearValorPuntuacion(puntuacion);
  return valor === null ? null : `${valor}${ESCALA_PUNTUACION}`;
}
