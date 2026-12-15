import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { TMDB_IMAGE_BASE_URL } from '@buscador/shared/constants';

function leer(ruta) {
  return readFileSync(resolve(import.meta.dirname, ruta), 'utf8').replace(/\r\n/g, '\n');
}

const [{ source, headers }] = JSON.parse(leer('../../../../vercel.json')).headers;
const csp = headers.find(({ key }) => key === 'Content-Security-Policy').value;

describe('cabeceras de seguridad de vercel.json', () => {
  it('la CSP permite el script del tema de index.html, y solo ese', () => {
    const scripts = [...leer('../../index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)];
    const hashes = scripts.map(
      ([, codigo]) => `'sha256-${createHash('sha256').update(codigo).digest('base64')}'`,
    );

    expect(csp).toContain(`script-src 'self' ${hashes.join(' ')};`);
  });

  it('la CSP permite las imágenes de TMDB y no deja mostrar la web en un iframe', () => {
    expect(csp).toContain(new URL(TMDB_IMAGE_BASE_URL).origin);
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it('se aplican a la web y no a la API, que tiene las suyas', () => {
    const ruta = new RegExp(`^${source}$`);

    expect(ruta.test('/')).toBe(true);
    expect(ruta.test('/iniciar-sesion')).toBe(true);
    expect(ruta.test('/api/health')).toBe(false);
  });
});
