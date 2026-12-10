import { FUENTE_PUNTUACION, TIPO_TITULO } from '@buscador/shared/constants';
import { crearLimite } from './rateLimit.config.js';

const ONE_MINUTE_MS = 60 * 1000;
const ONE_HOUR_MS = 60 * ONE_MINUTE_MS;
const ONE_DAY_MINUTES = 24 * 60;

export const RUTA_MDBLIST_POR_TIPO = Object.freeze({
  [TIPO_TITULO.PELICULA]: 'movie',
  [TIPO_TITULO.SERIE]: 'show',
});

export const FUENTE_PUNTUACION_POR_SOURCE_MDBLIST = Object.freeze({
  imdb: FUENTE_PUNTUACION.IMDB,
  tomatoes: FUENTE_PUNTUACION.ROTTEN_TOMATOES,
});

export const MDBLIST_CONFIG = Object.freeze({
  BASE_URL: 'https://api.mdblist.com/tmdb/',
  TIMEOUT_MS: 5000,
  MAX_CONCURRENT_REQUESTS: 2,
  MAX_REQUESTS_PER_DAY: 900,
  CACHE_TTL_MS: 24 * ONE_HOUR_MS,
  CACHE_MAX_ENTRIES: 5000,
  PAUSA_TRAS_FALLO_MS: 5 * ONE_MINUTE_MS,
  RATE_LIMIT_PUNTUACIONES: crearLimite(30),
  RATE_LIMIT_PUNTUACIONES_DIARIO: crearLimite(100, ONE_DAY_MINUTES),
});
