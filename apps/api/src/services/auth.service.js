import * as authRepository from '../repositories/auth.repository.js';
import * as intentoLoginRepository from '../repositories/intentoLogin.repository.js';
import { ForbiddenError, TooManyAttemptsError, UnauthenticatedError } from '../errors/index.js';
import * as perfilService from './perfil.service.js';
import { MAX_INTENTOS_LOGIN, MINUTOS_BLOQUEO_LOGIN } from '../config/cuenta.config.js';

// Mismo mensaje para mail inexistente y contraseña incorrecta:
// así no se puede averiguar qué mails están registrados.
const CREDENCIALES_INVALIDAS = 'El mail o la contraseña no son correctos';

/**
 * @typedef {import('../repositories/auth.repository.js').UsuarioSesion & { esAdmin: boolean }} UsuarioConAcceso
 */

/**
 * E4HU2: inicia sesión con mail y contraseña.
 * @returns {Promise<import('../repositories/auth.repository.js').Sesion>}
 */
export function iniciarSesion(credenciales, ip) {
  return autenticarConBloqueo(
    credenciales,
    () => new UnauthenticatedError(CREDENCIALES_INVALIDAS),
    ip,
  );
}

/**
 * Agrega `esAdmin` al usuario para que el front sepa si mostrar el panel.
 * Si no se puede leer el rol, la sesión sigue valiendo: el panel igual lo controla requireAdmin.
 * @returns {Promise<UsuarioConAcceso>}
 */
export async function agregarEsAdmin(user) {
  const esAdmin = await perfilService.esAdministrador(user.id).catch((error) => {
    console.error('No se pudo leer el rol del usuario', { usuarioId: user.id, error });
    return false;
  });
  return { ...user, esAdmin };
}

export async function verificarIdentidad(credenciales, ip) {
  const sesion = await autenticarConBloqueo(
    credenciales,
    () => new ForbiddenError('La contraseña actual no es correcta'),
    ip,
  );
  await authRepository.cerrarSesion(sesion.accessToken);
}

async function autenticarConBloqueo({ email, password }, crearErrorCredenciales, ip) {
  const bloqueadoHasta = await intentoLoginRepository.obtenerBloqueo(email);
  if (bloqueadoHasta) {
    throw new TooManyAttemptsError(bloqueadoHasta);
  }

  const sesion = await authRepository.iniciarSesionConPassword(email, password, ip);
  if (!sesion) {
    const nuevoBloqueo = await intentoLoginRepository.registrarFallido(
      email,
      MAX_INTENTOS_LOGIN,
      MINUTOS_BLOQUEO_LOGIN,
    );
    if (nuevoBloqueo) {
      throw new TooManyAttemptsError(nuevoBloqueo);
    }
    throw crearErrorCredenciales();
  }

  await intentoLoginRepository.limpiar(email);
  return sesion;
}

/**
 * Resuelve el usuario a partir de las cookies. Si el access token venció pero
 * el refresh token sigue siendo válido, devuelve también la sesión renovada
 * para que el controller actualice las cookies.
 *
 * @returns {Promise<{ user: import('../repositories/auth.repository.js').UsuarioSesion | null, sesionRenovada?: import('../repositories/auth.repository.js').Sesion }>}
 */
export async function obtenerSesion({ accessToken, refreshToken }, ip) {
  if (accessToken) {
    const user = await authRepository.obtenerUsuarioPorToken(accessToken, ip);
    if (user) {
      return { user };
    }
  }

  if (refreshToken) {
    const sesionRenovada = await renovarSesion(refreshToken, ip);
    if (sesionRenovada) {
      return { user: sesionRenovada.user, sesionRenovada };
    }
  }

  return { user: null };
}

/**
 * Cierra la sesión de este dispositivo revocando su refresh token. Si el access token
 * venció, primero lo renueva: Supabase necesita un access token válido para revocar.
 */
export function cerrarSesion(tokens, ip) {
  return revocarSesion(tokens, (accessToken) => authRepository.cerrarSesion(accessToken), ip);
}

export function cerrarTodasLasSesiones(tokens, ip) {
  return revocarSesion(
    tokens,
    (accessToken) => authRepository.cerrarSesion(accessToken, authRepository.ALCANCE_SESION.GLOBAL),
    ip,
  );
}

async function revocarSesion({ accessToken, refreshToken }, revocar, ip) {
  if (accessToken && (await revocar(accessToken))) {
    return;
  }

  const sesion = refreshToken ? await renovarSesion(refreshToken, ip) : null;
  if (sesion) {
    await revocar(sesion.accessToken);
  }
}

// Renovaciones en curso por refresh token. Si llegan dos requests a la vez con el mismo
// refresh token, el segundo espera la renovación del primero en lugar de usar un token que
// Supabase ya rotó. (Entre instancias distintas de la API lo cubre el intervalo de reuso
// del refresh token que tiene Supabase, 10 segundos por defecto.)
const renovacionesEnCurso = new Map();

function renovarSesion(refreshToken, ip) {
  let renovacion = renovacionesEnCurso.get(refreshToken);
  if (!renovacion) {
    renovacion = authRepository
      .refrescarSesion(refreshToken, ip)
      .finally(() => renovacionesEnCurso.delete(refreshToken));
    renovacionesEnCurso.set(refreshToken, renovacion);
  }
  return renovacion;
}
