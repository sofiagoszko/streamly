import { describe, it, expect } from 'vitest';
import { envSchema } from './env.config.js';

const REQUIRED_ENV = {
  SUPABASE_URL: 'http://localhost:54321',
  SUPABASE_PUBLISHABLE_KEY: 'clave-publica-de-prueba',
  SUPABASE_SECRET_KEY: 'clave-secreta-de-prueba',
};

describe('env.config', () => {
  it('mantiene deshabilitados los jobs programados si no se habilitan explícitamente', () => {
    const result = envSchema.safeParse(REQUIRED_ENV);

    expect(result.success).toBe(true);
    expect(result.data.NODE_CRON_RUN).toBe('false');
  });

  it('permite levantar la API sin MDBLIST_API_KEY y la acepta cuando está', () => {
    expect(envSchema.safeParse(REQUIRED_ENV).data.MDBLIST_API_KEY).toBeUndefined();
    expect(
      envSchema.safeParse({ ...REQUIRED_ENV, MDBLIST_API_KEY: 'clave' }).data.MDBLIST_API_KEY,
    ).toBe('clave');
  });

  it.each([undefined, 'http://streamly.example'])(
    'en producción rechaza FRONTEND_URL=%s',
    (FRONTEND_URL) => {
      const result = envSchema.safeParse({
        ...REQUIRED_ENV,
        NODE_ENV: 'production',
        FRONTEND_URL,
      });

      expect(result.success).toBe(false);
      expect(result.error.issues[0].path).toEqual(['FRONTEND_URL']);
    },
  );

  it('en producción acepta FRONTEND_URL con https', () => {
    const result = envSchema.safeParse({
      ...REQUIRED_ENV,
      NODE_ENV: 'production',
      FRONTEND_URL: 'https://streamly.example',
    });

    expect(result.success).toBe(true);
  });

  it.each(['yes', '1', ''])('rechaza NODE_CRON_RUN=%s', (value) => {
    const result = envSchema.safeParse({ ...REQUIRED_ENV, NODE_CRON_RUN: value });

    expect(result.success).toBe(false);
    expect(result.error.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: ['NODE_CRON_RUN'] })]),
    );
  });

  it('acepta IPs y subredes de confianza separadas por comas', () => {
    const result = envSchema.safeParse({
      ...REQUIRED_ENV,
      TRUST_PROXY: '127.0.0.1, 10.0.0.0/8, ::1, fc00::/7',
    });

    expect(result.success).toBe(true);
  });

  it('acepta CLIENT_IP_HEADER y lo pasa a minúsculas', () => {
    const result = envSchema.safeParse({ ...REQUIRED_ENV, CLIENT_IP_HEADER: ' X-Real-IP ' });

    expect(result.data.CLIENT_IP_HEADER).toBe('x-real-ip');
  });

  it.each(['x real ip', 'x-real-ip:'])('rechaza CLIENT_IP_HEADER=%s', (value) => {
    const result = envSchema.safeParse({ ...REQUIRED_ENV, CLIENT_IP_HEADER: value });

    expect(result.success).toBe(false);
    expect(result.error.issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: ['CLIENT_IP_HEADER'] })]),
    );
  });

  it.each(['true', '1', '0.0.0.0/0', '10.0.0.0/33', '10.0.0.0/8, true'])(
    'rechaza TRUST_PROXY=%s con un mensaje claro',
    (value) => {
      const result = envSchema.safeParse({ ...REQUIRED_ENV, TRUST_PROXY: value });

      expect(result.success).toBe(false);
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: ['TRUST_PROXY'],
            message: expect.stringContaining('TRUST_PROXY debe contener IPs'),
          }),
        ]),
      );
    },
  );
});
