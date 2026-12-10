/**
 * Permite guardar la respuesta en caché. Solo para rutas públicas cuya respuesta no
 * depende de quién la pide y que no escriben cookies.
 */
export function cacheControl({ maxAgeSeconds }) {
  const valor = `public, max-age=${maxAgeSeconds}`;

  return (_req, res, next) => {
    res.set('Cache-Control', valor);
    next();
  };
}
