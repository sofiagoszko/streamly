export function obtenerEtiquetaEnlace(nombre, plataformas = []) {
  if (plataformas.length === 0) {
    return `Ver detalle de ${nombre}`;
  }
  const nombresPlataformas = plataformas.map((plataforma) => plataforma.nombre).join(', ');
  return `Ver detalle de ${nombre}, disponible en ${nombresPlataformas}`;
}
