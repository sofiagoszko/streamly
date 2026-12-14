import { request } from '../../services/api.service.js';
import { RUTAS_API_AUTH } from './auth.constants.js';

export function registrar({ email }) {
  return request(RUTAS_API_AUTH.REGISTRO, { method: 'POST', body: { email } });
}

export function abrirEnlaceActivacion(token) {
  return request(RUTAS_API_AUTH.ABRIR_ENLACE_ACTIVACION, { method: 'POST', body: { token } });
}

export function activarCuenta({ password }) {
  return request(RUTAS_API_AUTH.ACTIVAR_CUENTA, { method: 'POST', body: { password } });
}

export function abrirEnlaceRecuperacion(token) {
  return request(RUTAS_API_AUTH.ABRIR_ENLACE_RECUPERACION, { method: 'POST', body: { token } });
}

export function solicitarRecuperacion(email) {
  return request(RUTAS_API_AUTH.RECUPERAR_PASSWORD, { method: 'POST', body: { email } });
}

export function restablecerPassword({ password }) {
  return request(RUTAS_API_AUTH.RESTABLECER_PASSWORD, { method: 'POST', body: { password } });
}
