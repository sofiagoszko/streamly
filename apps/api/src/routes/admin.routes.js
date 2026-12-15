import { Router } from 'express';
import { metricasAdminSchema, usuariosAdminSchema } from '@buscador/shared/schemas';
import { RATE_LIMIT_SESION } from '../config/cuenta.config.js';
import * as metricasController from '../controllers/metricas.controller.js';
import * as usuarioAdminController from '../controllers/usuarioAdmin.controller.js';
import { noStore } from '../middlewares/noStore.middleware.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';
import { requireAdmin } from '../middlewares/requireAdmin.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';

export const adminRoutes = Router();

// noStore va primero para que también lleven el encabezado las respuestas 401 y 403
adminRoutes.use(noStore, rateLimit(RATE_LIMIT_SESION), requireAdmin);

adminRoutes.get(
  '/usuarios',
  validate({ query: usuariosAdminSchema }),
  usuarioAdminController.listarUsuarios,
);

adminRoutes.get(
  '/metricas',
  validate({ query: metricasAdminSchema }),
  metricasController.obtenerMetricas,
);
