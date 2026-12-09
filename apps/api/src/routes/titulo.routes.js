import { z } from 'zod';
import { Router } from 'express';
import { REGION_PATTERN } from '@buscador/shared/constants';
import { comparacionDisponibilidadQuerySchema, tituloParamsSchema } from '@buscador/shared/schemas';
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
  '/:tipo/:tmdbId',
  limitarDetalle,
  validate({ params: tituloParamsSchema }),
  tituloController.obtenerDetalle,
);
