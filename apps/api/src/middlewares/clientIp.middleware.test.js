import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { clientIp } from './clientIp.middleware.js';

function crearApp() {
  const app = express();
  app.use(clientIp('x-real-ip'));
  app.get('/ip', (req, res) => res.json({ ip: req.ip }));
  return app;
}

describe('clientIp', () => {
  it('toma la IP del cliente del header configurado', async () => {
    const res = await request(crearApp()).get('/ip').set('X-Real-IP', '203.0.113.7');

    expect(res.body.ip).toBe('203.0.113.7');
  });

  it.each(['no-es-una-ip', '203.0.113.7, 198.51.100.1'])(
    'ignora el header si no es una sola IP válida (%s)',
    async (valor) => {
      const res = await request(crearApp()).get('/ip').set('X-Real-IP', valor);

      expect(res.body.ip).not.toBe(valor);
      expect(res.body.ip).toMatch(/127\.0\.0\.1|::1/);
    },
  );

  it('deja la IP de la conexión si no llega el header', async () => {
    const res = await request(crearApp()).get('/ip');

    expect(res.body.ip).toMatch(/127\.0\.0\.1|::1/);
  });
});
