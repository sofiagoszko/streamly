import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';

describe('GET /api/health', () => {
  it('responde 200 cuando la API está levantada', async () => {
    const res = await request(createApp()).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { status: 'ok' } });
  });

  it('responde 404 para una ruta que no existe', async () => {
    const res = await request(createApp()).get('/api/no-existe');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.error.message).not.toContain('/api/no-existe');
  });

  it('responde 400 si el cuerpo no es JSON válido', async () => {
    const res = await request(createApp())
      .post('/api/auth/sign-in')
      .set('Content-Type', 'application/json')
      .send('{"email":');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('responde 413 si el cuerpo supera el tamaño máximo', async () => {
    const res = await request(createApp())
      .post('/api/auth/sign-in')
      .send({ email: 'x'.repeat(200_000) });

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it.each([
    ['charset', { 'Content-Type': 'application/json; charset=foo' }],
    ['encoding', { 'Content-Type': 'application/json', 'Content-Encoding': 'foo' }],
  ])('responde 415 si el %s no es compatible', async (_caso, headers) => {
    const res = await request(createApp()).post('/api/auth/sign-in').set(headers).send('{}');

    expect(res.status).toBe(415);
    expect(res.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });

  it('responde 400 si la URL está mal codificada', async () => {
    const res = await request(createApp()).get('/api/titulos/%E0%A4%A/1');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it.each(['/api/health', '/api/no-existe'])('no deja guardar en caché %s', async (ruta) => {
    const res = await request(createApp()).get(ruta);

    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('no deja guardar en caché el error de una ruta pública con caché', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(createApp()).get('/api/titulos/destacados');

    expect(res.status).toBe(502);
    expect(res.headers['cache-control']).toBe('no-store');
    vi.restoreAllMocks();
  });
});
