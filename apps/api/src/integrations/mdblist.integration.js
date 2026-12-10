import { env } from '../config/env.config.js';
import {
  FUENTE_PUNTUACION_POR_SOURCE_MDBLIST,
  MDBLIST_CONFIG,
  RUTA_MDBLIST_POR_TIPO,
} from '../config/mdblist.config.js';
import { ExternalServiceError } from '../errors/index.js';
import { mdblistResponseSchema } from '../models/mdblist.model.js';
import { createConcurrencyLimiter } from '../utils/concurrencyLimiter.js';
import { fetchJson } from '../utils/fetchJson.js';
import { validateExternalResponse } from '../utils/validateExternalResponse.js';

export const MDBLIST_SERVICE = 'MDBList';
const limitarConcurrencia = createConcurrencyLimiter(MDBLIST_CONFIG.MAX_CONCURRENT_REQUESTS);

export function estaConfigurada() {
  return Boolean(env.MDBLIST_API_KEY);
}

function fuenteDeSource(source) {
  return Object.hasOwn(FUENTE_PUNTUACION_POR_SOURCE_MDBLIST, source)
    ? FUENTE_PUNTUACION_POR_SOURCE_MDBLIST[source]
    : null;
}

function normalizarPuntuaciones(ratings) {
  const porFuente = new Map();
  for (const rating of ratings) {
    const fuente = fuenteDeSource(rating?.source);
    if (fuente && Number.isFinite(rating?.value) && !porFuente.has(fuente)) {
      porFuente.set(fuente, { fuente, valor: rating.value });
    }
  }
  return [...porFuente.values()];
}

async function consultar({ tipo, tmdbId }) {
  const ruta = RUTA_MDBLIST_POR_TIPO[tipo];
  if (!ruta) {
    throw new TypeError(`Tipo de título inválido: ${tipo}`);
  }
  if (!estaConfigurada()) {
    throw new ExternalServiceError(MDBLIST_SERVICE, new Error('Falta configurar MDBLIST_API_KEY'));
  }

  const url = new URL(`${ruta}/${tmdbId}/`, MDBLIST_CONFIG.BASE_URL);
  url.searchParams.set('apikey', env.MDBLIST_API_KEY);

  try {
    return await fetchJson(url, {
      service: MDBLIST_SERVICE,
      timeoutMs: MDBLIST_CONFIG.TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof ExternalServiceError && error.cause?.status === 404) {
      return null;
    }
    throw error;
  }
}

export function obtenerPuntuaciones({ tipo, tmdbId }) {
  return limitarConcurrencia(async () => {
    const response = await consultar({ tipo, tmdbId });
    if (!response) {
      return [];
    }
    const { ratings } = validateExternalResponse(mdblistResponseSchema, response, MDBLIST_SERVICE);
    return normalizarPuntuaciones(ratings);
  });
}
