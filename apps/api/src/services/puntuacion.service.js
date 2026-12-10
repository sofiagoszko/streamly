import { env } from '../config/env.config.js';
import { MDBLIST_CONFIG } from '../config/mdblist.config.js';
import { ExternalServiceError } from '../errors/index.js';
import * as mdblistIntegration from '../integrations/mdblist.integration.js';
import * as tmdbIntegration from '../integrations/tmdb.integration.js';
import { puntuacionesExternasSchema } from '../models/puntuacion.model.js';
import { createDailyBudget } from '../utils/dailyBudget.js';
import { createTtlCache } from '../utils/ttlCache.js';
import { validateExternalResponse } from '../utils/validateExternalResponse.js';

const SERVICE = 'MDBList';
const SIN_CONSULTAR = Object.freeze({ puntuaciones: null });

const puntuacionesCache = createTtlCache({
  ttlMs: MDBLIST_CONFIG.CACHE_TTL_MS,
  maxEntries: MDBLIST_CONFIG.CACHE_MAX_ENTRIES,
});
const presupuestoDiario = createDailyBudget({ limit: MDBLIST_CONFIG.MAX_REQUESTS_PER_DAY });
let pausadoHasta = 0;

function pausar(error) {
  const segundos = error.cause?.retryAfterSeconds;
  const duracionMs = Number.isFinite(segundos)
    ? segundos * 1000
    : MDBLIST_CONFIG.PAUSA_TRAS_FALLO_MS;
  pausadoHasta = Date.now() + duracionMs;
}

function puedeConsultar() {
  return Date.now() >= pausadoHasta && presupuestoDiario.tryConsume();
}

async function consultar({ tipo, tmdbId }) {
  const puntuaciones = await mdblistIntegration.obtenerPuntuaciones({ tipo, tmdbId });
  return validateExternalResponse(puntuacionesExternasSchema, puntuaciones, SERVICE);
}

export async function obtenerPuntuacionesExternas({ tipo, tmdbId }) {
  await tmdbIntegration.obtenerFicha(tipo, tmdbId);

  if (!env.MDBLIST_API_KEY) {
    return SIN_CONSULTAR;
  }

  const clave = `${tipo}:${tmdbId}`;
  const guardadas = puntuacionesCache.get(clave);
  if (guardadas !== undefined) {
    return { puntuaciones: guardadas };
  }
  if (!puedeConsultar()) {
    return SIN_CONSULTAR;
  }

  try {
    const puntuaciones = await puntuacionesCache.getOrSet(clave, () => consultar({ tipo, tmdbId }));
    return { puntuaciones };
  } catch (error) {
    if (!(error instanceof ExternalServiceError)) {
      throw error;
    }
    console.error(error);
    pausar(error);
    return SIN_CONSULTAR;
  }
}
