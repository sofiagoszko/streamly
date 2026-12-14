import { request } from '../../services/api.service.js';
import { RUTAS_API_AUTH } from './auth.constants.js';

export function registrar({ email, password }) {
  return request(RUTAS_API_AUTH.REGISTRO, { method: 'POST', body: { email, password } });
}

export function activarCuenta(token) {
  return request(RUTAS_API_AUTH.ACTIVAR_CUENTA, { method: 'POST', body: { token } });
}

export function solicitarRecuperacion(email) {
  return request(RUTAS_API_AUTH.RECUPERAR_PASSWORD, { method: 'POST', body: { email } });
}

export function restablecerPassword({ token, password }) {
  return request(RUTAS_API_AUTH.RESTABLECER_PASSWORD, {
    method: 'POST',
    body: { token, password },
  });
}
