import { AppError, NotFoundError } from '../errors/index.js';
import { describeError } from '../utils/describeError.js';
import { logSecurityEvent } from '../utils/securityLog.js';

const SECURITY_ERROR_CODES = new Set([
  'FORBIDDEN',
  'INVALID_LINK',
  'RATE_LIMITED',
  'TOO_MANY_ATTEMPTS',
]);

const BAD_REQUEST = Object.freeze({
  code: 'BAD_REQUEST',
  message: 'La solicitud no es válida',
});

const REQUEST_ERRORS = Object.freeze({
  413: { code: 'PAYLOAD_TOO_LARGE', message: 'El cuerpo del request es demasiado grande' },
  415: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'El formato del request no es compatible' },
});

export function notFoundHandler(_req, _res, next) {
  next(new NotFoundError());
}

// Errores de Express al leer el request (body, charset, URL), no del código de la app
function isRequestError(error) {
  return (
    error?.status >= 400 &&
    error.status < 500 &&
    (error.expose === true || error instanceof URIError)
  );
}

// Express reconoce el manejador de errores por tener 4 parámetros: no quitar `_next`.
export function errorHandler(error, req, res, _next) {
  res.set('Cache-Control', 'no-store');

  if (error instanceof AppError) {
    if (error.status >= 500) {
      console.error(describeError(error));
    } else if (SECURITY_ERROR_CODES.has(error.code)) {
      logSecurityEvent(error.code, req);
    }
    return res.status(error.status).json({
      error: { code: error.code, message: error.message, details: error.details },
    });
  }

  // JSON mal formado en el body
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'El cuerpo del request no es JSON válido' },
    });
  }

  if (isRequestError(error)) {
    return res.status(error.status).json({ error: REQUEST_ERRORS[error.status] ?? BAD_REQUEST });
  }

  console.error(describeError(error));
  return res.status(500).json({
    error: { code: 'INTERNAL', message: 'Ocurrió un error inesperado' },
  });
}
