export const ESCALA_PUNTUACION = '/10';

export function formatearValorPuntuacion(puntuacion) {
  return puntuacion === null || puntuacion === undefined ? null : puntuacion.toFixed(1);
}

export function formatearPuntuacion(puntuacion) {
  const valor = formatearValorPuntuacion(puntuacion);
  return valor === null ? null : `${valor}${ESCALA_PUNTUACION}`;
}
