import {
  LINK_ACCESS_TOKEN_COOKIE,
  LINK_REFRESH_TOKEN_COOKIE,
  clearLinkSessionCookies,
  clearSessionCookies,
  setLinkSessionCookies,
  setSessionCookies,
} from '../config/cookies.config.js';
import * as cuentaService from '../services/cuenta.service.js';
import { runInBackground } from '../utils/runInBackground.js';

function tokensEnlace(req) {
  return {
    accessToken: req.cookies?.[LINK_ACCESS_TOKEN_COOKIE],
    refreshToken: req.cookies?.[LINK_REFRESH_TOKEN_COOKIE],
  };
}

async function establecerPassword(req, res) {
  await cuentaService.establecerPasswordConEnlace(tokensEnlace(req), req.validated.body);
  clearLinkSessionCookies(res);
}

export async function registrar(req, res) {
  await cuentaService.registrarUsuario(req.validated.body);
  res.status(202).end();
}

export async function abrirEnlaceActivacion(req, res) {
  setLinkSessionCookies(res, await cuentaService.abrirEnlaceActivacion(req.validated.body));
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
  setLinkSessionCookies(res, await cuentaService.abrirEnlaceRecuperacion(req.validated.body));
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
  );
  setSessionCookies(res, sesion);
  res.status(204).end();
}

export async function solicitarCambioMail(req, res) {
  await cuentaService.solicitarCambioMail(req.user, req.validated.body);
  res.status(202).end();
}

export async function confirmarCambioMail(req, res) {
  const { user, sesion } = await cuentaService.confirmarCambioMail(req.validated.body, req.user);
  if (sesion) {
    setSessionCookies(res, sesion);
  }
  res.json({ data: { email: user.email } });
}

export async function eliminarCuenta(req, res) {
  await cuentaService.eliminarCuenta(req.user, req.validated.body, req.sessionTokens);
  clearSessionCookies(res);
  res.status(204).end();
}
