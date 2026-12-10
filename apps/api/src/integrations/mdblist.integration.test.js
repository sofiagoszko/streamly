import { afterEach, describe, expect, it, vi } from 'vitest';

const envMock = vi.hoisted(() => ({ env: { MDBLIST_API_KEY: 'clave-prueba' } }));

vi.mock('../config/env.config.js', () => envMock);

import { env } from '../config/env.config.js';
import { ExternalServiceError } from '../errors/index.js';
import { obtenerPuntuaciones } from './mdblist.integration.js';

function responder(body) {
  return vi.fn().mockResolvedValue({ ok: true, json: async () => body });
}

afterEach(() => {
  vi.unstubAllGlobals();
  env.MDBLIST_API_KEY = 'clave-prueba';
});

describe('mdblist.integration', () => {
  it('consulta por id de TMDB y devuelve solo las puntuaciones de IMDb y Rotten Tomatoes', async () => {
    const fetchMock = responder({
      title: 'Dune',
      ratings: [
        { source: 'imdb', value: 8.0, votes: 900000 },
        { source: 'metacritic', value: 74 },
        { source: 'tomatoes', value: 83 },
        { source: 'tomatoes', value: 10 },
        { source: 'constructor', value: 5 },
        { source: 'imdb', value: null },
      ],
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(obtenerPuntuaciones({ tipo: 'pelicula', tmdbId: 438631 })).resolves.toEqual([
      { fuente: 'imdb', valor: 8 },
      { fuente: 'rotten_tomatoes', valor: 83 },
    ]);

    const [url] = fetchMock.mock.calls[0];
    expect(url.origin).toBe('https://api.mdblist.com');
    expect(url.pathname).toBe('/tmdb/movie/438631/');
    expect(url.searchParams.get('apikey')).toBe('clave-prueba');
  });

  it('usa la ruta de series de MDBList', async () => {
    const fetchMock = responder({ ratings: [] });
    vi.stubGlobal('fetch', fetchMock);

    await expect(obtenerPuntuaciones({ tipo: 'serie', tmdbId: 1396 })).resolves.toEqual([]);
    expect(fetchMock.mock.calls[0][0].pathname).toBe('/tmdb/show/1396/');
  });

  it('devuelve una lista vacía si MDBList no conoce el título', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));

    await expect(obtenerPuntuaciones({ tipo: 'pelicula', tmdbId: 1 })).resolves.toEqual([]);
  });

  it('convierte un 429 en un error externo con los segundos de espera y sin la clave', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        headers: new Headers({ 'Retry-After': '120' }),
      }),
    );

    const error = await obtenerPuntuaciones({ tipo: 'pelicula', tmdbId: 2 }).catch((e) => e);

    expect(error).toBeInstanceOf(ExternalServiceError);
    expect(error.cause.status).toBe(429);
    expect(error.cause.retryAfterSeconds).toBe(120);
    expect(error.cause.message).not.toContain('clave-prueba');
  });

  it('rechaza una respuesta sin la lista de puntuaciones', async () => {
    vi.stubGlobal('fetch', responder({ response: false, error: 'API Limit Reached!' }));

    await expect(obtenerPuntuaciones({ tipo: 'pelicula', tmdbId: 3 })).rejects.toBeInstanceOf(
      ExternalServiceError,
    );
  });

  it('falla sin consultar si no está configurada la clave', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    env.MDBLIST_API_KEY = undefined;

    await expect(obtenerPuntuaciones({ tipo: 'pelicula', tmdbId: 4 })).rejects.toBeInstanceOf(
      ExternalServiceError,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
