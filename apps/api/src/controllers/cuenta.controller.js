import {
  LINK_ACCESS_TOKEN_COOKIE,
  LINK_PROOF_COOKIE,
  LINK_REFRESH_TOKEN_COOKIE,
  clearLinkSessionCookies,
  clearSessionCookies,
  setLinkSessionCookies,
  setSessionCookies,
} from '../config/cookies.config.js';
import * as cuentaService from '../services/cuenta.service.js';
import { runInBackground } from '../utils/runInBackground.js';
import { SECURITY_EVENT, logSecurityEvent } from '../utils/securityLog.js';

function tokensEnlace(req) {
  return {
    accessToken: req.cookies?.[LINK_ACCESS_TOKEN_COOKIE],
    refreshToken: req.cookies?.[LINK_REFRESH_TOKEN_COOKIE],
    proof: req.cookies?.[LINK_PROOF_COOKIE],
  };
}

async function establecerPassword(req, res) {
  const user = await cuentaService.establecerPasswordConEnlace(
    tokensEnlace(req),
    req.validated.body,
    req.ip,
  );
  logSecurityEvent(SECURITY_EVENT.PASSWORD_SET_BY_LINK, req, user.id);
  clearLinkSessionCookies(res);
}

export async function registrar(req, res) {
  await cuentaService.registrarUsuario(req.validated.body);
  res.status(202).end();
}

export async function abrirEnlaceActivacion(req, res) {
  setLinkSessionCookies(res, await cuentaService.abrirEnlaceActivacion(req.validated.body, req.ip));
  res.status(204).end();
}

export async function activarCuenta(req, res) {
  await establecerPassword(req, res);
  res.status(204).end();
}

export function solicitarRecuperacion(req, res) {
  runInBackground(cuentaService.solicitarRecuperacion(req.validated.body));
  res.status(202).end();
}

export async function abrirEnlaceRecuperacion(req, res) {
  setLinkSessionCookies(
    res,
    await cuentaService.abrirEnlaceRecuperacion(req.validated.body, req.ip),
  );
  res.status(204).end();
}

export async function restablecerPassword(req, res) {
  await establecerPassword(req, res);
  clearSessionCookies(res);
  res.status(204).end();
}

export async function cambiarPassword(req, res) {
  const sesion = await cuentaService.cambiarPassword(
    req.user,
    req.validated.body,
    req.sessionTokens,
    req.ip,
  );
  logSecurityEvent(SECURITY_EVENT.PASSWORD_CHANGED, req);
  setSessionCookies(res, sesion);
  res.status(204).end();
}

export async function solicitarCambioMail(req, res) {
  await cuentaService.solicitarCambioMail(req.user, req.validated.body, req.ip);
  logSecurityEvent(SECURITY_EVENT.EMAIL_CHANGE_REQUESTED, req);
  res.status(202).end();
}

export async function confirmarCambioMail(req, res) {
  const { user, sesion } = await cuentaService.confirmarCambioMail(
    req.validated.body,
    req.user,
    req.ip,
  );
  logSecurityEvent(SECURITY_EVENT.EMAIL_CHANGED, req, user.id);
  if (sesion) {
    setSessionCookies(res, sesion);
  }
  res.json({ data: { email: user.email } });
}

export async function eliminarCuenta(req, res) {
  await cuentaService.eliminarCuenta(req.user, req.validated.body, req.sessionTokens, req.ip);
  logSecurityEvent(SECURITY_EVENT.ACCOUNT_DELETED, req);
  clearSessionCookies(res);
  res.status(204).end();
}
