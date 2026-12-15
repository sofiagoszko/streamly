import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  clearSessionCookies,
  setSessionCookies,
} from '../config/cookies.config.js';
import { UnauthenticatedError } from '../errors/index.js';
import * as authService from '../services/auth.service.js';
import { SECURITY_EVENT, logSecurityEvent } from '../utils/securityLog.js';

export async function iniciarSesion(req, res) {
  const sesion = await authService.iniciarSesion(req.validated.body, req.ip).catch((error) => {
    if (error instanceof UnauthenticatedError) {
      logSecurityEvent(SECURITY_EVENT.SIGN_IN_FAILED, req);
    }
    throw error;
  });
  setSessionCookies(res, sesion);
  res.json({ data: { user: await authService.agregarEsAdmin(sesion.user) } });
}

/**
 * Las cookies se borran aunque falle la revocación: el usuario pidió salir de este dispositivo.
 * El error igual se propaga para que quede registrado y el front se entere.
 */
export async function cerrarSesion(req, res) {
  try {
    await authService.cerrarSesion(
      {
        accessToken: req.cookies?.[ACCESS_TOKEN_COOKIE],
        refreshToken: req.cookies?.[REFRESH_TOKEN_COOKIE],
      },
      req.ip,
    );
  } finally {
    clearSessionCookies(res);
  }
  res.status(204).end();
}

/** Sin sesión responde 200 con `data: null`: no es un error, el front solo consulta. */
export async function obtenerSesion(req, res) {
  res.json({ data: req.user ? { user: await authService.agregarEsAdmin(req.user) } : null });
}
