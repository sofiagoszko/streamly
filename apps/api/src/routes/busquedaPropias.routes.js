import { Router } from 'express';
import { busquedaPropiasSchema } from '@buscador/shared/schemas';
import { TMDB_CONFIG } from '../config/tmdb.config.js';
import * as busquedaPropiasController from '../controllers/busquedaPropias.controller.js';
import { detectRegion } from '../middlewares/detectRegion.middleware.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';
import { requireSession } from '../middlewares/requireSession.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';

export const busquedaPropiasRoutes = Router();

const limitarBusquedaPropias = rateLimit(TMDB_CONFIG.RATE_LIMIT_BUSQUEDA);

busquedaPropiasRoutes.get(
  '/',
  limitarBusquedaPropias,
  requireSession,
  validate({ query: busquedaPropiasSchema }),
  detectRegion,
  busquedaPropiasController.buscar,
);
