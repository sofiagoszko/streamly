import { MINUTOS_VENCIMIENTO_ENLACE } from '@buscador/shared/constants';
import { env } from './env.config.js';

export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';

// El refresh token de Supabase no vence solo; la cookie dura 30 días sin actividad
const REFRESH_TOKEN_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** Opciones comunes: el front nunca puede leer los tokens desde JavaScript. */
export const sessionCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};

/**
 * Guarda los tokens de la sesión en cookies httpOnly.
 * @param {import('express').Response} res
 * @param {{ accessToken: string, refreshToken: string, expiresIn: number }} session
 */
export function setSessionCookies(res, session) {
  res.cookie(ACCESS_TOKEN_COOKIE, session.accessToken, {
    ...sessionCookieOptions,
    maxAge: session.expiresIn * 1000,
  });
  res.cookie(REFRESH_TOKEN_COOKIE, session.refreshToken, {
    ...sessionCookieOptions,
    maxAge: REFRESH_TOKEN_MAX_AGE_MS,
  });
}

/** @param {import('express').Response} res */
export function clearSessionCookies(res) {
  res.clearCookie(ACCESS_TOKEN_COOKIE, sessionCookieOptions);
  res.clearCookie(REFRESH_TOKEN_COOKIE, sessionCookieOptions);
}

// Sesión que abre un enlace de un mail (activar cuenta, restablecer contraseña). No inicia
// sesión en la app: solo sirve para elegir la contraseña y dura lo mismo que el enlace.
export const LINK_ACCESS_TOKEN_COOKIE = 'link_access_token';
export const LINK_REFRESH_TOKEN_COOKIE = 'link_refresh_token';
export const LINK_PROOF_COOKIE = 'link_proof';

const linkCookieOptions = { ...sessionCookieOptions, sameSite: 'strict', path: '/api/auth' };

/** @param {import('express').Response} res */
export function setLinkSessionCookies(res, session) {
  const opciones = { ...linkCookieOptions, maxAge: MINUTOS_VENCIMIENTO_ENLACE * 60_000 };
  res.cookie(LINK_ACCESS_TOKEN_COOKIE, session.accessToken, opciones);
  res.cookie(LINK_REFRESH_TOKEN_COOKIE, session.refreshToken, opciones);
  res.cookie(LINK_PROOF_COOKIE, session.proof, opciones);
}

/** @param {import('express').Response} res */
export function clearLinkSessionCookies(res) {
  res.clearCookie(LINK_ACCESS_TOKEN_COOKIE, linkCookieOptions);
  res.clearCookie(LINK_REFRESH_TOKEN_COOKIE, linkCookieOptions);
  res.clearCookie(LINK_PROOF_COOKIE, linkCookieOptions);
}
