import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from './env.config.js';
import { createAuthClient } from './supabase.config.js';

const IP = '203.0.113.7';
const OTRA_IP = '198.51.100.4';
const CREDENCIALES = { email: 'ana@mail.com', password: 'Segura#2026' };

function headersEnviados() {
  return fetch.mock.calls.map(([, opciones]) => new Headers(opciones.headers));
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ code: 'invalid_credentials' }, { status: 400 })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('createAuthClient', () => {
  it('informa la IP del usuario y usa la clave secreta', async () => {
    await createAuthClient(IP).signInWithPassword(CREDENCIALES);

    const [headers] = headersEnviados();
    expect(headers.get('Sb-Forwarded-For')).toBe(IP);
    expect(headers.get('apikey')).toBe(env.SUPABASE_SECRET_KEY);
  });

  it('no manda el header si no hay IP', async () => {
    await createAuthClient().signInWithPassword(CREDENCIALES);

    const [headers] = headersEnviados();
    expect(headers.has('Sb-Forwarded-For')).toBe(false);
  });

  it('cada cliente informa su propia IP', async () => {
    const uno = createAuthClient(IP);
    const otro = createAuthClient(OTRA_IP);

    await uno.signInWithPassword(CREDENCIALES);
    await otro.signInWithPassword(CREDENCIALES);

    expect(headersEnviados().map((headers) => headers.get('Sb-Forwarded-For'))).toEqual([
      IP,
      OTRA_IP,
    ]);
  });

  it('no permite consultar tablas', () => {
    const cliente = createAuthClient(IP);

    expect(cliente.from).toBeUndefined();
    expect(cliente.rpc).toBeUndefined();
  });
});
