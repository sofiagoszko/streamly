import { Router } from 'express';
import { tituloParamsSchema } from '@buscador/shared/schemas';
import { RATE_LIMIT_SESION } from '../config/cuenta.config.js';
import { RATE_LIMIT_AGREGAR_WATCHLIST } from '../config/watchlist.config.js';
import * as watchlistController from '../controllers/watchlist.controller.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';
import { requireSession } from '../middlewares/requireSession.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { watchlistQuerySchema } from '../models/watchlist.model.js';

export const watchlistRoutes = Router();

const limitarAgregar = rateLimit(RATE_LIMIT_AGREGAR_WATCHLIST);

watchlistRoutes.use(rateLimit(RATE_LIMIT_SESION), requireSession);
watchlistRoutes.get('/', validate({ query: watchlistQuerySchema }), watchlistController.listar);
watchlistRoutes.get(
  '/:tipo/:tmdbId',
  validate({ params: tituloParamsSchema }),
  watchlistController.obtenerEstado,
);
watchlistRoutes.put(
  '/:tipo/:tmdbId',
  limitarAgregar,
  validate({ params: tituloParamsSchema }),
  watchlistController.agregar,
);
watchlistRoutes.delete(
  '/:tipo/:tmdbId',
  validate({ params: tituloParamsSchema }),
  watchlistController.quitar,
);
