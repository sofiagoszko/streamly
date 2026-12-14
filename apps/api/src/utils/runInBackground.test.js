import { describe, it, expect, vi } from 'vitest';
import { waitUntil } from '@vercel/functions';
import { runInBackground } from './runInBackground.js';

vi.mock('@vercel/functions', () => ({ waitUntil: vi.fn() }));

describe('runInBackground', () => {
  it('le pide a la plataforma que espere la tarea después de responder', () => {
    const tarea = Promise.resolve();

    runInBackground(tarea);

    expect(waitUntil).toHaveBeenCalledWith(tarea);
  });

  it('no falla si la tarea no devuelve una promesa', () => {
    expect(() => runInBackground(undefined)).not.toThrow();
    expect(waitUntil).toHaveBeenLastCalledWith(expect.any(Promise));
  });
});
