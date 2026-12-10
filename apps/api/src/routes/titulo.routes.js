import { z } from 'zod';
import { Router } from 'express';
import { REGION_PATTERN } from '@buscador/shared/constants';
import { comparacionDisponibilidadQuerySchema, tituloParamsSchema } from '@buscador/shared/schemas';
import { MDBLIST_CONFIG } from '../config/mdblist.config.js';
import { STREAMING_AVAILABILITY_CONFIG } from '../config/streamingAvailability.config.js';
import { TMDB_CONFIG } from '../config/tmdb.config.js';
import * as tituloController from '../controllers/titulo.controller.js';
import { cacheControl } from '../middlewares/cacheControl.middleware.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';
import { requireSession } from '../middlewares/requireSession.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';

const tituloQuerySchema = z.object({
  region: z.string().regex(REGION_PATTERN).optional(),
});

export const tituloRoutes = Router();

const limitarDisponibilidad = rateLimit(STREAMING_AVAILABILITY_CONFIG.RATE_LIMIT_DISPONIBILIDAD);
const limitarComparacion = rateLimit(STREAMING_AVAILABILITY_CONFIG.RATE_LIMIT_COMPARACION);
const limitarDetalle = rateLimit(TMDB_CONFIG.RATE_LIMIT_DETALLE);
const limitarDestacados = rateLimit(TMDB_CONFIG.RATE_LIMIT_DESTACADOS);
const limitarSimilares = rateLimit(TMDB_CONFIG.RATE_LIMIT_SIMILARES);
const limitarPuntuaciones = rateLimit(MDBLIST_CONFIG.RATE_LIMIT_PUNTUACIONES);
const limitarPuntuacionesDiario = rateLimit(MDBLIST_CONFIG.RATE_LIMIT_PUNTUACIONES_DIARIO);

tituloRoutes.get(
  '/destacados',
  limitarDestacados,
  cacheControl({ maxAgeSeconds: TMDB_CONFIG.MAX_AGE_DESTACADOS_SEGUNDOS }),
  tituloController.listarDestacados,
);

tituloRoutes.get(
  '/:tipo/:tmdbId/disponibilidad/comparacion',
  limitarComparacion,
  requireSession,
  validate({ params: tituloParamsSchema, query: comparacionDisponibilidadQuerySchema }),
  tituloController.compararDisponibilidad,
);

tituloRoutes.get(
  '/:tipo/:tmdbId/disponibilidad',
  limitarDisponibilidad,
  validate({ params: tituloParamsSchema, query: tituloQuerySchema }),
  tituloController.obtenerDisponibilidad,
);

tituloRoutes.get(
  '/:tipo/:tmdbId/puntuaciones',
  limitarPuntuaciones,
  limitarPuntuacionesDiario,
  validate({ params: tituloParamsSchema }),
  tituloController.obtenerPuntuaciones,
);

tituloRoutes.get(
  '/:tipo/:tmdbId/similares',
  limitarSimilares,
  validate({ params: tituloParamsSchema, query: tituloQuerySchema }),
  tituloController.listarSimilares,
);

tituloRoutes.get(
  '/:tipo/:tmdbId',
  limitarDetalle,
  validate({ params: tituloParamsSchema }),
  tituloController.obtenerDetalle,
);
