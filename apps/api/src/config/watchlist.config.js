import { crearLimite } from './rateLimit.config.js';

export const WATCHLIST_PAGE_SIZE = 20;
export const RATE_LIMIT_AGREGAR_WATCHLIST = crearLimite(30);
