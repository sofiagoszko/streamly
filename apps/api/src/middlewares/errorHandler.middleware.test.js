import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  DatabaseError,
  ExternalServiceError,
  ForbiddenError,
  NotFoundError,
} from '../errors/index.js';
import { errorHandler, notFoundHandler } from './errorHandler.middleware.js';

function crearRes() {
  const res = {};
  res.status = vi.fn(() => res);
  res.json = vi.fn(() => res);
  res.set = vi.fn(() => res);
  return res;
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('errorHandler', () => {
  it('responde un AppError con su estado y código, sin registrarlo si es 4xx', () => {
    const res = crearRes();

    errorHandler(new NotFoundError('No está'), {}, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'NOT_FOUND', message: 'No está', details: undefined },
    });
    expect(console.error).not.toHaveBeenCalled();
  });

  it('registra los AppError 5xx sin exponer la causa', () => {
    const res = crearRes();

    errorHandler(new DatabaseError(new Error('detalle interno')), {}, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(JSON.stringify(res.json.mock.calls[0][0])).not.toContain('detalle interno');
    expect(console.error).toHaveBeenCalled();
  });

  it('no registra el mail del destinatario cuando falla el envío de un mail', () => {
    const causa = Object.assign(new Error('550 5.1.1 <ana@mail.com>'), {
      rejected: ['ana@mail.com'],
    });

    errorHandler(new ExternalServiceError('el servicio de mails', causa), {}, crearRes(), vi.fn());

    const registro = JSON.stringify(console.error.mock.calls);
    expect(registro).toContain('550 5.1.1');
    expect(registro).not.toContain('ana@mail.com');
  });

  it('responde 400 INVALID_JSON si el body no es JSON válido', () => {
    const res = crearRes();

    errorHandler({ type: 'entity.parse.failed' }, {}, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json.mock.calls[0][0].error.code).toBe('INVALID_JSON');
  });

  it('registra como evento de seguridad un acceso sin permiso', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const req = {
      method: 'GET',
      originalUrl: '/api/admin/usuarios?mail=ana@mail.com',
      user: { id: 'u1', email: 'ana@mail.com' },
      get: () => 'req-1',
    };

    errorHandler(new ForbiddenError(), req, crearRes(), vi.fn());

    expect(JSON.parse(console.warn.mock.calls[0][0])).toEqual({
      type: 'security',
      event: 'FORBIDDEN',
      method: 'GET',
      path: '/api/admin/usuarios',
      userId: 'u1',
      requestId: 'req-1',
    });
  });

  it('no trata como error del request un 4xx de una librería', () => {
    const res = crearRes();

    errorHandler(Object.assign(new Error('interno'), { status: 422 }), {}, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(console.error).toHaveBeenCalled();
  });

  it('responde 500 INTERNAL ante un error desconocido', () => {
    const res = crearRes();

    errorHandler(new TypeError('x is undefined'), {}, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      error: { code: 'INTERNAL', message: 'Ocurrió un error inesperado' },
    });
  });
});

describe('notFoundHandler', () => {
  it('pasa un NotFoundError', () => {
    const next = vi.fn();

    notFoundHandler({}, {}, next);

    expect(next.mock.calls[0][0]).toBeInstanceOf(NotFoundError);
  });
});
