import { jwtVerify } from 'jose';
import { isAuthSessionMissingError } from '@supabase/supabase-js';
import { supabaseAdmin, createAuthClient } from '../config/supabase.config.js';
import { JWT_CONFIG, supabaseJwks } from '../config/jwt.config.js';
import { TAMANO_PAGINA_USUARIOS } from '../config/cuenta.config.js';
import {
  ConflictError,
  ExternalServiceError,
  InactiveAccountError,
  PasswordRejectedError,
  RateLimitError,
} from '../errors/index.js';

/**
 * @typedef {object} UsuarioSesion
 * @property {string} id
 * @property {string} email
 */

/**
 * @typedef {object} Sesion
 * @property {string} accessToken
 * @property {string} refreshToken
 * @property {number} expiresIn Segundos hasta que vence el access token
 * @property {UsuarioSesion} user
 */

const SERVICIO_AUTENTICACION = 'el servicio de autenticación';

export const ALCANCE_SESION = Object.freeze({ LOCAL: 'local', GLOBAL: 'global' });

export const TIPO_ENLACE = Object.freeze({
  RECUPERACION: Object.freeze({ generar: 'recovery', verificar: 'recovery' }),
  CAMBIO_MAIL: Object.freeze({
    generar: 'email_change_new',
    verificar: 'email_change',
    mensajeConflicto: 'No podés usar ese mail. Probá con otro.',
  }),
  ACTIVACION: Object.freeze({ generar: 'invite', verificar: 'invite' }),
});

/** @returns {Sesion} */
function toSesion(session) {
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresIn: session.expires_in,
    user: toUsuario(session.user),
  };
}

/** @returns {UsuarioSesion} */
function toUsuario(user) {
  return { id: user.id, email: user.email };
}

// Errores de Supabase Auth que significan que el token o la sesión ya no sirven.
// Cualquier otro (429 por límite de solicitudes, 5xx, red) es una falla del servicio:
// no debe borrar las cookies ni contar como intento fallido.
const CODIGOS_SESION_INVALIDA = new Set([
  'bad_jwt',
  'session_not_found',
  'session_expired',
  'refresh_token_not_found',
  'refresh_token_already_used',
  'user_not_found',
  'user_banned',
]);

function esSesionInvalida(error) {
  return (
    CODIGOS_SESION_INVALIDA.has(error.code) ||
    isAuthSessionMissingError(error) ||
    error.status === 401 ||
    error.status === 403
  );
}

function errorDelServicio(error) {
  if (error.status === 429 || error.code === 'over_request_rate_limit') {
    return new RateLimitError(error);
  }
  return new ExternalServiceError(SERVICIO_AUTENTICACION, error);
}

/**
 * @returns {Promise<Sesion | null>} null si el mail o la contraseña no coinciden
 */
export async function iniciarSesionConPassword(email, password, ip) {
  const { data, error } = await createAuthClient(ip).signInWithPassword({ email, password });

  if (error) {
    if (error.code === 'invalid_credentials') {
      return null;
    }
    if (error.code === 'email_not_confirmed') {
      throw new InactiveAccountError();
    }
    throw errorDelServicio(error);
  }
  return toSesion(data.session);
}

const CODIGOS_TOKEN_INVALIDO = new Set([
  'ERR_JWT_EXPIRED',
  'ERR_JWT_INVALID',
  'ERR_JWT_CLAIM_VALIDATION_FAILED',
  'ERR_JWS_INVALID',
  'ERR_JWS_SIGNATURE_VERIFICATION_FAILED',
  'ERR_JWKS_NO_MATCHING_KEY',
  'ERR_JOSE_ALG_NOT_ALLOWED',
  'ERR_JOSE_NOT_SUPPORTED',
]);

async function esTokenBienFirmado(accessToken) {
  try {
    await jwtVerify(accessToken, supabaseJwks, {
      issuer: JWT_CONFIG.ISSUER,
      audience: JWT_CONFIG.AUDIENCE,
      requiredClaims: ['sub', 'exp'],
    });
    return true;
  } catch (error) {
    if (CODIGOS_TOKEN_INVALIDO.has(error.code)) {
      return false;
    }
    throw new ExternalServiceError(SERVICIO_AUTENTICACION, error);
  }
}

/**
 * Verifica el access token localmente y después consulta a Supabase Auth si la sesión sigue
 * abierta: un token robado deja de servir apenas se cierra la sesión o se borra la cuenta.
 * @returns {Promise<UsuarioSesion | null>} null si el token no es válido o la sesión se cerró
 */
export async function obtenerUsuarioPorToken(accessToken, ip) {
  if (!(await esTokenBienFirmado(accessToken))) {
    return null;
  }

  const { data, error } = await createAuthClient(ip).getUser(accessToken);
  if (error) {
    if (esSesionInvalida(error)) {
      return null;
    }
    throw errorDelServicio(error);
  }
  return toUsuario(data.user);
}

/** @returns {Promise<Sesion | null>} null si el refresh token no es válido */
export async function refrescarSesion(refreshToken, ip) {
  const { data, error } = await createAuthClient(ip).refreshSession({
    refresh_token: refreshToken,
  });

  if (error) {
    if (esSesionInvalida(error)) {
      return null;
    }
    throw errorDelServicio(error);
  }
  return data.session ? toSesion(data.session) : null;
}

/**
 * Revoca el refresh token de esta sesión (solo este dispositivo).
 * @returns {Promise<boolean>} false si el access token ya no es válido y no se pudo revocar
 */
export async function cerrarSesion(accessToken, alcance = ALCANCE_SESION.LOCAL) {
  const { error } = await supabaseAdmin.auth.admin.signOut(accessToken, alcance);

  if (error) {
    if (esSesionInvalida(error)) {
      return false;
    }
    throw errorDelServicio(error);
  }
  return true;
}

const CODIGOS_MAIL_EN_USO = new Set(['email_exists', 'user_already_exists']);

export async function generarEnlace(tipo, { email, nuevoEmail }) {
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({
    type: tipo.generar,
    email,
    ...(nuevoEmail && { newEmail: nuevoEmail }),
  });

  if (error) {
    if (error.code === 'user_not_found') {
      return null;
    }
    if (CODIGOS_MAIL_EN_USO.has(error.code)) {
      throw new ConflictError(tipo.mensajeConflicto);
    }
    throw errorDelServicio(error);
  }
  return data.properties.hashed_token;
}

export async function verificarEnlace(tipo, tokenHash, ip) {
  const { data, error } = await createAuthClient(ip).verifyOtp({
    token_hash: tokenHash,
    type: tipo.verificar,
  });

  if (error) {
    if (error.code === 'otp_expired' || esSesionInvalida(error)) {
      return null;
    }
    throw errorDelServicio(error);
  }
  return {
    user: toUsuario(data.user),
    appMetadata: data.user.app_metadata ?? {},
    sesion: data.session ? toSesion(data.session) : null,
  };
}

/** @returns {Promise<string | null>} null si el usuario ya no existe */
export async function obtenerEmail(id) {
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(id);

  if (error) {
    if (error.code === 'user_not_found' || error.status === 404) {
      return null;
    }
    throw errorDelServicio(error);
  }
  return data.user.email ?? null;
}

const MENSAJES_PASSWORD_RECHAZADA = Object.freeze({
  same_password: 'Tu contraseña nueva tiene que ser distinta de la anterior.',
  weak_password: 'Esa contraseña no es segura. Probá con otra.',
});

export async function actualizarUsuario(id, { password, appMetadata }) {
  const { error } = await supabaseAdmin.auth.admin.updateUserById(id, {
    password,
    app_metadata: appMetadata,
  });

  if (error) {
    const mensajePasswordRechazada = MENSAJES_PASSWORD_RECHAZADA[error.code];
    if (mensajePasswordRechazada) {
      throw new PasswordRejectedError(mensajePasswordRechazada);
    }
    throw errorDelServicio(error);
  }
}

/** @returns {Promise<string[]>} ids de las cuentas sin activar creadas antes de `creadasAntesDe` */
export async function listarUsuariosSinActivar(creadasAntesDe) {
  const ids = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page,
      perPage: TAMANO_PAGINA_USUARIOS,
    });
    if (error) {
      throw errorDelServicio(error);
    }

    for (const user of data.users) {
      if (!user.email_confirmed_at && new Date(user.created_at) < creadasAntesDe) {
        ids.push(user.id);
      }
    }
    if (data.users.length < TAMANO_PAGINA_USUARIOS) {
      return ids;
    }
  }
}

export async function eliminarUsuario(id) {
  const { error } = await supabaseAdmin.auth.admin.deleteUser(id);

  if (error && error.code !== 'user_not_found') {
    throw errorDelServicio(error);
  }
}
