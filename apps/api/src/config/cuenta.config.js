import { env } from './env.config.js';
import { ONE_DAY_MINUTES, crearLimite } from './rateLimit.config.js';

export const COOLDOWN_ENVIO_MAIL = Object.freeze({
  ttlMs: 60_000,
  maxEntries: 1000,
});

export const MAX_MAILS_REGISTRO_POR_DIA = 200;
export const ANTIGUEDAD_CUENTA_SIN_ACTIVAR_MS = 7 * ONE_DAY_MINUTES * 60_000;
export const TAMANO_PAGINA_USUARIOS = 1000;

export const MAX_INTENTOS_LOGIN = 5;
export const MINUTOS_BLOQUEO_LOGIN = 15;

export const RATE_LIMIT_RECUPERACION = crearLimite(5, 15);
export const RATE_LIMIT_REGISTRO = crearLimite(5, 15);
export const RATE_LIMIT_REGISTRO_DIARIO = crearLimite(20, ONE_DAY_MINUTES);
export const RATE_LIMIT_INICIO_SESION = crearLimite(10, 15);
export const RATE_LIMIT_ENLACE_CUENTA = crearLimite(10, 15);
export const RATE_LIMIT_CAMBIO_CUENTA = crearLimite(10, 15);
export const RATE_LIMIT_SESION = crearLimite(120);

export function crearEnlace(ruta, token) {
  const url = new URL(ruta, env.FRONTEND_URL);
  if (token) {
    url.hash = new URLSearchParams({ token }).toString();
  }
  return url.toString();
}
