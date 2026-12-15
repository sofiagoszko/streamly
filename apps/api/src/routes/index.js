import { Router } from 'express';
import { busquedaRoutes } from './busqueda.routes.js';
import { busquedaPropiasRoutes } from './busquedaPropias.routes.js';
import { animoRoutes } from './animo.routes.js';
import { authRoutes } from './auth.routes.js';
import { regionRoutes } from './region.routes.js';
import { tituloRoutes } from './titulo.routes.js';
import { plataformaRoutes } from './plataforma.routes.js';
import { watchlistRoutes } from './watchlist.routes.js';
import { adminRoutes } from './admin.routes.js';
import { noStore } from '../middlewares/noStore.middleware.js';

export const routes = Router();

routes.use(noStore);

routes.get('/health', (_req, res) => res.json({ data: { status: 'ok' } }));
routes.use('/busqueda/propias', busquedaPropiasRoutes);
routes.use('/busqueda/animo', animoRoutes);
routes.use('/busqueda', busquedaRoutes);
routes.use('/titulos', tituloRoutes);
routes.use('/auth', authRoutes);
routes.use('/region', regionRoutes);
routes.use('/plataformas', plataformaRoutes);
routes.use('/watchlist', watchlistRoutes);
routes.use('/admin', adminRoutes);
