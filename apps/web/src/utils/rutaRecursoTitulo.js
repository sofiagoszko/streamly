export function rutaRecursoTitulo(base, tipo, tmdbId) {
  return `${base}/${encodeURIComponent(tipo)}/${encodeURIComponent(tmdbId)}`;
}
