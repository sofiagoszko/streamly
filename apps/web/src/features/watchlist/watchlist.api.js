import { request } from '../../services/api.service.js';
import { rutaRecursoTitulo } from '../../utils/rutaRecursoTitulo.js';
import { RUTA_API_WATCHLIST } from './watchlist.constants.js';

function rutaTitulo(tipo, tmdbId) {
  return rutaRecursoTitulo(RUTA_API_WATCHLIST, tipo, tmdbId);
}

export function listarWatchlist({ pagina, signal } = {}) {
  return request(RUTA_API_WATCHLIST, { params: { pagina }, signal });
}

export function obtenerEstadoWatchlist({ tipo, tmdbId, signal }) {
  return request(rutaTitulo(tipo, tmdbId), { signal });
}

export function agregarAWatchlist({ tipo, tmdbId }) {
  return request(rutaTitulo(tipo, tmdbId), { method: 'PUT' });
}

export function quitarDeWatchlist({ tipo, tmdbId }) {
  return request(rutaTitulo(tipo, tmdbId), { method: 'DELETE' });
}
