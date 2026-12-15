import { RUTAS_ENLACE_MAIL } from '@buscador/shared/constants';
import * as authRepository from '../repositories/auth.repository.js';
import * as intentoLoginRepository from '../repositories/intentoLogin.repository.js';
import * as authService from './auth.service.js';
import * as emailService from './email.service.js';
import {
  ANTIGUEDAD_CUENTA_SIN_ACTIVAR_MS,
  COOLDOWN_ENVIO_MAIL,
  MAX_MAILS_REGISTRO_POR_DIA,
  crearEnlace,
} from '../config/cuenta.config.js';
import {
  ConflictError,
  InvalidLinkError,
  RateLimitError,
  UnauthenticatedError,
} from '../errors/index.js';
import { createDailyBudget } from '../utils/dailyBudget.js';
import { describeError } from '../utils/describeError.js';
import { createLinkProof, isValidLinkProof } from '../utils/linkProof.js';
import { createTtlCache } from '../utils/ttlCache.js';

const { TIPO_ENLACE } = authRepository;

const recuperacionesRecientes = createTtlCache(COOLDOWN_ENVIO_MAIL);
const cambiosMailRecientes = createTtlCache(COOLDOWN_ENVIO_MAIL);
const activacionesRecientes = createTtlCache(COOLDOWN_ENVIO_MAIL);
const presupuestoRegistro = createDailyBudget({ limit: MAX_MAILS_REGISTRO_POR_DIA });

function logError(contexto, error) {
  console.error(contexto, describeError(error));
}

export function registrarUsuario({ email }) {
  return activacionesRecientes.getOrSet(email.toLowerCase(), () => enviarActivacion(email));
}

async function enviarActivacion(email) {
  if (!presupuestoRegistro.tryConsume()) {
    throw new RateLimitError(new Error('Se agotó el cupo diario de mails de registro'));
  }

  const token = await authRepository
    .generarEnlace(TIPO_ENLACE.ACTIVACION, { email })
    .catch((error) => {
      if (error instanceof ConflictError) {
        return null;
      }
      throw error;
    });

  if (token) {
    await emailService.enviarActivacionCuenta(
      email,
      crearEnlace(RUTAS_ENLACE_MAIL.ACTIVAR_CUENTA, token),
    );
  } else {
    await emailService.enviarAvisoCuentaExistente(
      email,
      crearEnlace(RUTAS_ENLACE_MAIL.INICIAR_SESION),
    );
  }
}

export function abrirEnlaceActivacion(datos, ip) {
  return abrirEnlace(TIPO_ENLACE.ACTIVACION, datos, ip);
}

export function solicitarRecuperacion({ email }) {
  return recuperacionesRecientes
    .getOrSet(email.toLowerCase(), () => enviarRecuperacion(email))
    .catch((error) => logError('No se pudo enviar la recuperación de contraseña', error));
}

async function enviarRecuperacion(email) {
  const token = await authRepository.generarEnlace(TIPO_ENLACE.RECUPERACION, { email });
  if (token) {
    await emailService.enviarRecuperacionPassword(
      email,
      crearEnlace(RUTAS_ENLACE_MAIL.RESTABLECER_PASSWORD, token),
    );
  }
}

export function abrirEnlaceRecuperacion(datos, ip) {
  return abrirEnlace(TIPO_ENLACE.RECUPERACION, datos, ip);
}

/**
 * Gasta el token del enlace y devuelve su sesión, con la que después se elige la contraseña.
 * Así un enlace ya usado se detecta al abrirlo y no al enviar el formulario.
 */
async function abrirEnlace(tipo, { token }, ip) {
  const { sesion } = await verificarEnlace(tipo, token, ip);
  if (!sesion) {
    throw new InvalidLinkError();
  }
  return { ...sesion, proof: createLinkProof(sesion.user.id) };
}

/** Elige la contraseña con la sesión de un enlace de activación o de recuperación. */
export async function establecerPasswordConEnlace({ proof, ...tokensEnlace }, { password }, ip) {
  const { user, sesionRenovada } = await authService.obtenerSesion(tokensEnlace, ip);
  if (!user || !isValidLinkProof(proof, user.id)) {
    throw new InvalidLinkError();
  }

  await authRepository.actualizarUsuario(user.id, { password });

  await intentar('No se pudieron cerrar las sesiones tras elegir la contraseña', () =>
    authService.cerrarTodasLasSesiones(sesionRenovada ?? tokensEnlace, ip),
  );
  await intentar('No se pudieron limpiar los intentos de ingreso', () =>
    intentoLoginRepository.limpiar(user.email),
  );
  return user;
}

async function intentar(contexto, accion) {
  try {
    await accion();
  } catch (error) {
    logError(contexto, error);
  }
}

export async function cambiarPassword(usuario, { currentPassword, newPassword }, tokens, ip) {
  await authService.verificarIdentidad({ email: usuario.email, password: currentPassword }, ip);
  await authRepository.actualizarUsuario(usuario.id, { password: newPassword });
  await authService.cerrarTodasLasSesiones(tokens, ip);
  return authService.iniciarSesion({ email: usuario.email, password: newPassword }, ip);
}

export async function solicitarCambioMail(usuario, { email: nuevoEmail, password }, ip) {
  if (nuevoEmail.toLowerCase() === usuario.email.toLowerCase()) {
    throw new ConflictError('Ese ya es tu mail actual.');
  }
  if (cambiosMailRecientes.get(usuario.id)) {
    throw new RateLimitError(new Error('Cambio de mail pedido dentro del cooldown'));
  }

  await authService.verificarIdentidad({ email: usuario.email, password }, ip);

  const token = await authRepository.generarEnlace(TIPO_ENLACE.CAMBIO_MAIL, {
    email: usuario.email,
    nuevoEmail,
  });
  if (!token) {
    throw new UnauthenticatedError();
  }

  await authRepository.actualizarUsuario(usuario.id, {
    appMetadata: { mail_anterior: usuario.email },
  });
  await emailService.enviarConfirmacionCambioMail(
    nuevoEmail,
    crearEnlace(RUTAS_ENLACE_MAIL.CONFIRMAR_MAIL, token),
  );
  cambiosMailRecientes.set(usuario.id, true);
}

export async function confirmarCambioMail({ token }, usuarioActual, ip) {
  const { user, appMetadata, sesion } = await verificarEnlace(TIPO_ENLACE.CAMBIO_MAIL, token, ip);

  const emailAnterior = appMetadata.mail_anterior;
  if (emailAnterior) {
    await emailService
      .enviarAvisoCambioMail(emailAnterior, user.email)
      .catch((error) => logError('No se pudo avisar el cambio al mail anterior', error));
    await authRepository.actualizarUsuario(user.id, { appMetadata: { mail_anterior: null } });
  }

  if (sesion && usuarioActual?.id !== user.id) {
    await authService
      .cerrarSesion(sesion, ip)
      .catch((error) => logError('No se pudo revocar la sesión del enlace', error));
    return { user, sesion: null };
  }
  return { user, sesion };
}

export async function eliminarCuenta(usuario, { password }, tokens, ip) {
  await authService.verificarIdentidad({ email: usuario.email, password }, ip);
  await intentoLoginRepository.limpiar(usuario.email);
  await authService.cerrarTodasLasSesiones(tokens, ip);
  await authRepository.eliminarUsuario(usuario.id);
}

export async function eliminarCuentasSinActivar(ahora = new Date()) {
  const corte = new Date(ahora.getTime() - ANTIGUEDAD_CUENTA_SIN_ACTIVAR_MS);
  const ids = await authRepository.listarUsuariosSinActivar(corte);
  const resultado = { eliminadas: 0, errores: [] };

  for (const id of ids) {
    try {
      await authRepository.eliminarUsuario(id);
      resultado.eliminadas += 1;
    } catch (error) {
      logError('No se pudo eliminar una cuenta sin activar', error);
      resultado.errores.push(`Cuenta ${id}: ${error.message}`);
    }
  }
  return resultado;
}

async function verificarEnlace(tipo, token, ip) {
  const resultado = await authRepository.verificarEnlace(tipo, token, ip);
  if (!resultado) {
    throw new InvalidLinkError();
  }
  return resultado;
}
