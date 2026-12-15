import { Router } from 'express';
import { RATE_LIMIT_SESION } from '../config/cuenta.config.js';
import * as regionController from '../controllers/region.controller.js';
import { loadSession } from '../middlewares/loadSession.middleware.js';
import { detectRegion } from '../middlewares/detectRegion.middleware.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';

export const regionRoutes = Router();

const limitarRegion = rateLimit(RATE_LIMIT_SESION);

regionRoutes.get('/', limitarRegion, loadSession, detectRegion, regionController.obtener);
