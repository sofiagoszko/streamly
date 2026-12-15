import { describe, expect, it } from 'vitest';
import { ExternalServiceError } from '../errors/index.js';
import { describeError } from './describeError.js';

describe('describeError', () => {
  it('saca los mails del mensaje, el stack y la causa, y conserva lo que sirve para diagnosticar', () => {
    const causa = Object.assign(new Error('550 5.1.1 <ana.perez+tv@mail.com.ar>: no existe'), {
      code: 'EENVELOPE',
      rejected: ['ana.perez+tv@mail.com.ar'],
    });

    const descripcion = describeError(new ExternalServiceError('el servicio de mails', causa));

    expect(descripcion).toMatchObject({
      name: 'ExternalServiceError',
      code: 'EXTERNAL_SERVICE',
      status: 502,
      cause: { code: 'EENVELOPE', message: '550 5.1.1 <[mail]>: no existe' },
    });
    expect(descripcion.stack).toContain('describeError.test.js');
    expect(JSON.stringify(descripcion)).not.toContain('ana.perez');
    expect(descripcion.cause).not.toHaveProperty('rejected');
  });

  it('no confunde con un mail la ruta de un paquete con scope', () => {
    const error = new Error('falló');
    error.stack = 'at file:///app/node_modules/@supabase/auth-js/dist/index.js:1:2';

    expect(describeError(error).stack).toBe(error.stack);
  });

  it('corta las causas circulares', () => {
    const error = new Error('falló');
    error.cause = error;

    expect(() => JSON.stringify(describeError(error))).not.toThrow();
  });

  it('acepta valores que no son errores', () => {
    expect(describeError('falló ana@mail.com')).toEqual({ message: 'falló [mail]' });
    expect(describeError(undefined)).toEqual({ message: 'undefined' });
  });
});
