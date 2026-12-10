import { ZodError } from 'zod';
import { MDBLIST_CONFIG } from '../config/mdblist.config.js';
import { ExternalServiceError } from '../errors/index.js';
import * as mdblistIntegration from '../integrations/mdblist.integration.js';
import * as tmdbIntegration from '../integrations/tmdb.integration.js';
import { puntuacionesExternasSchema } from '../models/puntuacion.model.js';
import { createDailyBudget } from '../utils/dailyBudget.js';
import { createTtlCache } from '../utils/ttlCache.js';
import { validateExternalResponse } from '../utils/validateExternalResponse.js';

const SIN_CONSULTAR = Object.freeze({ puntuaciones: null });
const HTTP_TOO_MANY_REQUESTS = 429;
const HTTP_SERVER_ERROR = 500;

const puntuacionesCache = createTtlCache({
  ttlMs: MDBLIST_CONFIG.CACHE_TTL_MS,
  maxEntries: MDBLIST_CONFIG.CACHE_MAX_ENTRIES,
});
const presupuestoDiario = createDailyBudget({ limit: MDBLIST_CONFIG.MAX_REQUESTS_PER_DAY });
let pausadoHasta = 0;

function esFallaDelServicio({ cause }) {
  const status = cause?.status;
  if (status === undefined) {
    return !(cause instanceof ZodError);
  }
  return status === HTTP_TOO_MANY_REQUESTS || status >= HTTP_SERVER_ERROR;
}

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
  return validateExternalResponse(
    puntuacionesExternasSchema,
    puntuaciones,
    mdblistIntegration.MDBLIST_SERVICE,
  );
}

export async function obtenerPuntuacionesExternas({ tipo, tmdbId }) {
  await tmdbIntegration.obtenerFicha(tipo, tmdbId);

  if (!mdblistIntegration.estaConfigurada()) {
    return SIN_CONSULTAR;
  }

  const clave = `${tipo}:${tmdbId}`;
  if (!puntuacionesCache.has(clave) && !puedeConsultar()) {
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
    if (esFallaDelServicio(error)) {
      pausar(error);
    }
    return SIN_CONSULTAR;
  }
}
