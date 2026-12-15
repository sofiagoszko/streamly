import { Router } from 'express';
import {
  accountActivationSchema,
  accountDeletionSchema,
  emailChangeSchema,
  linkTokenSchema,
  passwordChangeSchema,
  passwordRecoverySchema,
  passwordResetSchema,
  signInSchema,
  signUpSchema,
} from '@buscador/shared/schemas';
import * as authController from '../controllers/auth.controller.js';
import * as cuentaController from '../controllers/cuenta.controller.js';
import {
  RATE_LIMIT_CAMBIO_CUENTA,
  RATE_LIMIT_ENLACE_CUENTA,
  RATE_LIMIT_INICIO_SESION,
  RATE_LIMIT_RECUPERACION,
  RATE_LIMIT_REGISTRO,
  RATE_LIMIT_REGISTRO_DIARIO,
  RATE_LIMIT_SESION,
} from '../config/cuenta.config.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { loadSession } from '../middlewares/loadSession.middleware.js';
import { requireSession } from '../middlewares/requireSession.middleware.js';

export const authRoutes = Router();

const limitarRecuperacion = rateLimit(RATE_LIMIT_RECUPERACION);
const limitarRegistro = rateLimit(RATE_LIMIT_REGISTRO);
const limitarRegistroDiario = rateLimit(RATE_LIMIT_REGISTRO_DIARIO);
const limitarInicioSesion = rateLimit(RATE_LIMIT_INICIO_SESION);
const limitarEnlaceCuenta = rateLimit(RATE_LIMIT_ENLACE_CUENTA);
const limitarActivacion = rateLimit(RATE_LIMIT_ENLACE_CUENTA);
const limitarCambioPassword = rateLimit(RATE_LIMIT_CAMBIO_CUENTA);
const limitarCambioMail = rateLimit(RATE_LIMIT_CAMBIO_CUENTA);
const limitarEliminarCuenta = rateLimit(RATE_LIMIT_CAMBIO_CUENTA);
const limitarSesion = rateLimit(RATE_LIMIT_SESION);

authRoutes.post(
  '/sign-up',
  limitarRegistro,
  limitarRegistroDiario,
  validate({ body: signUpSchema }),
  cuentaController.registrar,
);
authRoutes.post(
  '/account-activation/verify',
  limitarActivacion,
  validate({ body: linkTokenSchema }),
  cuentaController.abrirEnlaceActivacion,
);
authRoutes.post(
  '/account-activation',
  limitarActivacion,
  validate({ body: accountActivationSchema }),
  cuentaController.activarCuenta,
);
authRoutes.post(
  '/sign-in',
  limitarInicioSesion,
  validate({ body: signInSchema }),
  authController.iniciarSesion,
);
// Sin límite: con un 429 las cookies quedarían vivas aunque la web muestre la sesión cerrada
authRoutes.post('/sign-out', authController.cerrarSesion);
authRoutes.get('/session', limitarSesion, loadSession, authController.obtenerSesion);

authRoutes.post(
  '/password-recovery',
  limitarRecuperacion,
  validate({ body: passwordRecoverySchema }),
  cuentaController.solicitarRecuperacion,
);
authRoutes.post(
  '/password-reset/verify',
  limitarEnlaceCuenta,
  validate({ body: linkTokenSchema }),
  cuentaController.abrirEnlaceRecuperacion,
);
authRoutes.post(
  '/password-reset',
  limitarEnlaceCuenta,
  validate({ body: passwordResetSchema }),
  cuentaController.restablecerPassword,
);
authRoutes.post(
  '/password-change',
  limitarCambioPassword,
  requireSession,
  validate({ body: passwordChangeSchema }),
  cuentaController.cambiarPassword,
);
authRoutes.post(
  '/email-change',
  limitarCambioMail,
  requireSession,
  validate({ body: emailChangeSchema }),
  cuentaController.solicitarCambioMail,
);
authRoutes.post(
  '/email-change/confirm',
  limitarEnlaceCuenta,
  loadSession,
  validate({ body: linkTokenSchema }),
  cuentaController.confirmarCambioMail,
);
authRoutes.delete(
  '/account',
  limitarEliminarCuenta,
  requireSession,
  validate({ body: accountDeletionSchema }),
  cuentaController.eliminarCuenta,
);
