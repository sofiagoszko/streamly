import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MINUTOS_VENCIMIENTO_ENLACE } from '@buscador/shared/constants';
import { createLinkProof, isValidLinkProof } from './linkProof.js';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2030-01-01T12:00:00Z'));
});

afterEach(() => vi.useRealTimers());

describe('linkProof', () => {
  it('acepta la prueba del mismo usuario mientras no venza', () => {
    const prueba = createLinkProof('u1');

    vi.advanceTimersByTime(MINUTOS_VENCIMIENTO_ENLACE * 60_000 - 1);

    expect(isValidLinkProof(prueba, 'u1')).toBe(true);
  });

  it('rechaza una prueba vencida', () => {
    const prueba = createLinkProof('u1');

    vi.advanceTimersByTime(MINUTOS_VENCIMIENTO_ENLACE * 60_000);

    expect(isValidLinkProof(prueba, 'u1')).toBe(false);
  });

  it('rechaza la prueba de otro usuario', () => {
    expect(isValidLinkProof(createLinkProof('u2'), 'u1')).toBe(false);
  });

  it('rechaza una prueba con el vencimiento alterado', () => {
    const [vencimiento, firma] = createLinkProof('u1').split('.');

    expect(isValidLinkProof(`${Number(vencimiento) + 60_000}.${firma}`, 'u1')).toBe(false);
  });

  it.each([undefined, '', 'cualquiera', '9999999999999.', '9999999999999.abc'])(
    'rechaza una prueba ausente o mal formada: %s',
    (prueba) => {
      expect(isValidLinkProof(prueba, 'u1')).toBe(false);
    },
  );
});
