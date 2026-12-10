import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAX_IPS_REGISTRADAS } from '../config/rateLimit.config.js';
import { rateLimit } from './rateLimit.middleware.js';

afterEach(() => vi.useRealTimers());

describe('rateLimit', () => {
  it('limita las solicitudes por IP y libera la ventana al vencer', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-17T12:00:00Z'));
    const middleware = rateLimit({ maxRequests: 1, windowMs: 60_000 });
    const req = { ip: '192.0.2.10', socket: {} };
    const res = { setHeader: vi.fn() };
    const next = vi.fn();

    middleware(req, res, next);
    expect(next).toHaveBeenCalledWith();

    next.mockClear();
    middleware(req, res, next);
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ status: 429, code: 'RATE_LIMITED' }),
    );
    expect(res.setHeader).toHaveBeenCalledWith('Retry-After', 60);

    vi.advanceTimersByTime(60_000);
    next.mockClear();
    middleware(req, res, next);
    expect(next).toHaveBeenCalledWith();
  });

  it('mantiene ventanas independientes para cada IP', () => {
    const middleware = rateLimit({ maxRequests: 1, windowMs: 60_000 });
    const res = { setHeader: vi.fn() };
    const next = vi.fn();

    middleware({ ip: '192.0.2.1', socket: {} }, res, next);
    middleware({ ip: '192.0.2.2', socket: {} }, res, next);

    expect(next).toHaveBeenCalledTimes(2);
    expect(next).toHaveBeenNthCalledWith(1);
    expect(next).toHaveBeenNthCalledWith(2);
  });

  it('cuenta juntas las IPv6 de la misma red /64', () => {
    const middleware = rateLimit({ maxRequests: 1, windowMs: 60_000 });
    const res = { setHeader: vi.fn() };
    const next = vi.fn();

    middleware({ ip: '2001:db8:aa:1::1', socket: {} }, res, next);
    middleware({ ip: '2001:0db8:00aa:0001:ffff:1:2:3', socket: {} }, res, next);
    middleware({ ip: '2001:db8:aa:2::1', socket: {} }, res, next);

    expect(next).toHaveBeenNthCalledWith(1);
    expect(next).toHaveBeenNthCalledWith(2, expect.objectContaining({ status: 429 }));
    expect(next).toHaveBeenNthCalledWith(3);
  });

  it('cuenta por separado las IPv4 que llegan mapeadas en IPv6', () => {
    const middleware = rateLimit({ maxRequests: 1, windowMs: 60_000 });
    const res = { setHeader: vi.fn() };
    const next = vi.fn();

    middleware({ ip: '::ffff:192.0.2.1', socket: {} }, res, next);
    middleware({ ip: '::ffff:192.0.2.2', socket: {} }, res, next);
    middleware({ ip: '192.0.2.1', socket: {} }, res, next);

    expect(next).toHaveBeenNthCalledWith(1);
    expect(next).toHaveBeenNthCalledWith(2);
    expect(next).toHaveBeenNthCalledWith(3, expect.objectContaining({ status: 429 }));
  });

  it('con ventanas largas sin vencer descarta las IPs más viejas al superar el máximo registrado', () => {
    const middleware = rateLimit({ maxRequests: 1, windowMs: 24 * 60 * 60_000 });
    const res = { setHeader: vi.fn() };
    const next = vi.fn();
    const ip = (indice) => ({ ip: `10.0.${Math.floor(indice / 256)}.${indice % 256}`, socket: {} });

    for (let indice = 0; indice <= MAX_IPS_REGISTRADAS; indice += 1) {
      middleware(ip(indice), res, next);
    }
    next.mockClear();

    middleware(ip(MAX_IPS_REGISTRADAS), res, next);
    middleware(ip(0), res, next);

    expect(next).toHaveBeenNthCalledWith(1, expect.objectContaining({ status: 429 }));
    expect(next).toHaveBeenNthCalledWith(2);
  });
});
