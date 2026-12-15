import { Router } from 'express';
import { RATE_LIMIT_SESION } from '../config/cuenta.config.js';
import * as plataformaController from '../controllers/plataforma.controller.js';
import { plataformaIdParamsSchema } from '../models/plataforma.model.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { requireSession } from '../middlewares/requireSession.middleware.js';

export const plataformaRoutes = Router();

plataformaRoutes.use(rateLimit(RATE_LIMIT_SESION));
plataformaRoutes.get('/', plataformaController.listar);
plataformaRoutes.get('/propias', requireSession, plataformaController.listarPropias);
plataformaRoutes.put(
  '/propias/:plataformaId',
  requireSession,
  validate({ params: plataformaIdParamsSchema }),
  plataformaController.agregarPropia,
);
plataformaRoutes.delete(
  '/propias/:plataformaId',
  requireSession,
  validate({ params: plataformaIdParamsSchema }),
  plataformaController.quitarPropia,
);
