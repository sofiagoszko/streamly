import { request } from '../../services/api.service.js';
import { rutaRecursoTitulo } from '../../utils/rutaRecursoTitulo.js';
import { RUTA_API_TITULOS } from './detalle.constants.js';

function rutaTitulo(tipo, tmdbId) {
  return rutaRecursoTitulo(RUTA_API_TITULOS, tipo, tmdbId);
}

export function listarPostersDestacados({ signal } = {}) {
  return request(`${RUTA_API_TITULOS}/destacados`, { signal });
}

export function obtenerDetalleTitulo({ tipo, tmdbId, signal }) {
  return request(rutaTitulo(tipo, tmdbId), { signal });
}

export function obtenerDisponibilidad({ tipo, tmdbId, region, signal }) {
  return request(`${rutaTitulo(tipo, tmdbId)}/disponibilidad`, { params: { region }, signal });
}

export function obtenerPuntuaciones({ tipo, tmdbId, signal }) {
  return request(`${rutaTitulo(tipo, tmdbId)}/puntuaciones`, { signal });
}

export function listarTitulosSimilares({ tipo, tmdbId, region, signal }) {
  return request(`${rutaTitulo(tipo, tmdbId)}/similares`, { params: { region }, signal });
}

export function compararDisponibilidad({ tipo, tmdbId, regiones, signal }) {
  return request(`${rutaTitulo(tipo, tmdbId)}/disponibilidad/comparacion`, {
    params: { regiones: regiones.join(',') },
    signal,
  });
}
