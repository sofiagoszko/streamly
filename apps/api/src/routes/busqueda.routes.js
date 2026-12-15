import { Router } from 'express';
import {
  busquedaSchema,
  personaBusquedaSchema,
  personaIdBusquedaSchema,
} from '@buscador/shared/schemas';
import { RATE_LIMIT_SESION } from '../config/cuenta.config.js';
import * as busquedaController from '../controllers/busqueda.controller.js';
import { TMDB_CONFIG } from '../config/tmdb.config.js';
import { loadSession } from '../middlewares/loadSession.middleware.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';

export const busquedaRoutes = Router();

const limitarBusqueda = rateLimit(TMDB_CONFIG.RATE_LIMIT_BUSQUEDA);
const limitarBusquedaPersonas = rateLimit(TMDB_CONFIG.RATE_LIMIT_PERSONAS);

busquedaRoutes.get('/generos', rateLimit(RATE_LIMIT_SESION), busquedaController.listarGeneros);
busquedaRoutes.get(
  '/personas',
  limitarBusquedaPersonas,
  validate({ query: personaBusquedaSchema }),
  busquedaController.buscarPersonas,
);
busquedaRoutes.get(
  '/personas/:id',
  limitarBusquedaPersonas,
  validate({ params: personaIdBusquedaSchema }),
  busquedaController.obtenerPersona,
);
busquedaRoutes.get(
  '/',
  limitarBusqueda,
  validate({ query: busquedaSchema }),
  loadSession,
  busquedaController.buscar,
);
