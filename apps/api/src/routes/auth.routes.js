import { Router } from 'express';
import {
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
} from '../config/cuenta.config.js';
import { rateLimit } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { loadSession } from '../middlewares/loadSession.middleware.js';
import { requireSession } from '../middlewares/requireSession.middleware.js';

export const authRoutes = Router();

const limitarRecuperacion = rateLimit(RATE_LIMIT_RECUPERACION);
const limitarRegistro = rateLimit(RATE_LIMIT_REGISTRO);
const limitarInicioSesion = rateLimit(RATE_LIMIT_INICIO_SESION);
const limitarEnlaceCuenta = rateLimit(RATE_LIMIT_ENLACE_CUENTA);
const limitarActivacion = rateLimit(RATE_LIMIT_ENLACE_CUENTA);
const limitarCambioPassword = rateLimit(RATE_LIMIT_CAMBIO_CUENTA);
const limitarCambioMail = rateLimit(RATE_LIMIT_CAMBIO_CUENTA);
const limitarEliminarCuenta = rateLimit(RATE_LIMIT_CAMBIO_CUENTA);

authRoutes.post(
  '/sign-up',
  limitarRegistro,
  validate({ body: signUpSchema }),
  cuentaController.registrar,
);
authRoutes.post(
  '/account-activation',
  limitarActivacion,
  validate({ body: linkTokenSchema }),
  cuentaController.activarCuenta,
);
authRoutes.post(
  '/sign-in',
  limitarInicioSesion,
  validate({ body: signInSchema }),
  authController.iniciarSesion,
);
authRoutes.post('/sign-out', authController.cerrarSesion);
authRoutes.get('/session', loadSession, authController.obtenerSesion);

authRoutes.post(
  '/password-recovery',
  limitarRecuperacion,
  validate({ body: passwordRecoverySchema }),
  cuentaController.solicitarRecuperacion,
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
