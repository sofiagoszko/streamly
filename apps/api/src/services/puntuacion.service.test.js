import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const { envMock, LIMITE_DIARIO } = vi.hoisted(() => ({
  envMock: { env: { MDBLIST_API_KEY: 'clave-prueba' } },
  LIMITE_DIARIO: 3,
}));

vi.mock('../config/env.config.js', () => envMock);
vi.mock('../config/mdblist.config.js', async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    MDBLIST_CONFIG: { ...original.MDBLIST_CONFIG, MAX_REQUESTS_PER_DAY: LIMITE_DIARIO },
  };
});
vi.mock('../integrations/mdblist.integration.js', () => ({ obtenerPuntuaciones: vi.fn() }));
vi.mock('../integrations/tmdb.integration.js', () => ({ obtenerFicha: vi.fn() }));

import { env } from '../config/env.config.js';
import { MDBLIST_CONFIG } from '../config/mdblist.config.js';
import { ExternalServiceError, NotFoundError } from '../errors/index.js';
import * as mdblistIntegration from '../integrations/mdblist.integration.js';
import * as tmdbIntegration from '../integrations/tmdb.integration.js';
import { obtenerPuntuacionesExternas } from './puntuacion.service.js';

const PUNTUACIONES = [
  { fuente: 'imdb', valor: 8.3 },
  { fuente: 'rotten_tomatoes', valor: 92 },
];

let dia = 0;
let tmdbId = 0;

function siguienteTitulo() {
  tmdbId += 1;
  return { tipo: 'pelicula', tmdbId };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  dia += 2;
  vi.setSystemTime(new Date(Date.UTC(2026, 0, dia, 12)));
  env.MDBLIST_API_KEY = 'clave-prueba';
  tmdbIntegration.obtenerFicha.mockResolvedValue({});
  mdblistIntegration.obtenerPuntuaciones.mockResolvedValue(PUNTUACIONES);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterAll(() => {
  vi.useRealTimers();
});

describe('obtenerPuntuacionesExternas', () => {
  it('devuelve las puntuaciones validadas y las cachea sin volver a gastar cupo', async () => {
    const titulo = siguienteTitulo();

    await expect(obtenerPuntuacionesExternas(titulo)).resolves.toEqual({
      puntuaciones: PUNTUACIONES,
    });
    await obtenerPuntuacionesExternas(titulo);

    expect(mdblistIntegration.obtenerPuntuaciones).toHaveBeenCalledOnce();
    expect(tmdbIntegration.obtenerFicha).toHaveBeenCalledWith('pelicula', titulo.tmdbId);
  });

  it('no consulta MDBList si el título no existe en TMDB', async () => {
    tmdbIntegration.obtenerFicha.mockRejectedValue(new NotFoundError());

    await expect(obtenerPuntuacionesExternas(siguienteTitulo())).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(mdblistIntegration.obtenerPuntuaciones).not.toHaveBeenCalled();
  });

  it('devuelve null sin consultar cuando falta la clave', async () => {
    env.MDBLIST_API_KEY = undefined;

    await expect(obtenerPuntuacionesExternas(siguienteTitulo())).resolves.toEqual({
      puntuaciones: null,
    });
    expect(mdblistIntegration.obtenerPuntuaciones).not.toHaveBeenCalled();
  });

  it('deja de consultar al agotar el cupo del día y lo renueva al día siguiente (UTC)', async () => {
    for (let consulta = 0; consulta < LIMITE_DIARIO; consulta += 1) {
      await obtenerPuntuacionesExternas(siguienteTitulo());
    }

    await expect(obtenerPuntuacionesExternas(siguienteTitulo())).resolves.toEqual({
      puntuaciones: null,
    });
    expect(mdblistIntegration.obtenerPuntuaciones).toHaveBeenCalledTimes(LIMITE_DIARIO);

    vi.setSystemTime(new Date(Date.UTC(2026, 0, dia + 1, 0, 1)));
    await expect(obtenerPuntuacionesExternas(siguienteTitulo())).resolves.toEqual({
      puntuaciones: PUNTUACIONES,
    });
  });

  it('degrada a null y se pausa los segundos que pide MDBList tras un 429', async () => {
    const causa = Object.assign(new Error('HTTP 429'), { status: 429, retryAfterSeconds: 60 });
    mdblistIntegration.obtenerPuntuaciones.mockRejectedValueOnce(
      new ExternalServiceError('MDBList', causa),
    );

    await expect(obtenerPuntuacionesExternas(siguienteTitulo())).resolves.toEqual({
      puntuaciones: null,
    });
    await obtenerPuntuacionesExternas(siguienteTitulo());
    expect(mdblistIntegration.obtenerPuntuaciones).toHaveBeenCalledOnce();

    vi.setSystemTime(Date.now() + 61_000);
    await expect(obtenerPuntuacionesExternas(siguienteTitulo())).resolves.toEqual({
      puntuaciones: PUNTUACIONES,
    });
  });

  it('se pausa el tiempo configurado ante otro fallo y no cachea el error', async () => {
    const titulo = siguienteTitulo();
    mdblistIntegration.obtenerPuntuaciones.mockRejectedValueOnce(
      new ExternalServiceError('MDBList', new Error('timeout')),
    );

    await expect(obtenerPuntuacionesExternas(titulo)).resolves.toEqual({ puntuaciones: null });

    vi.setSystemTime(Date.now() + MDBLIST_CONFIG.PAUSA_TRAS_FALLO_MS);
    await expect(obtenerPuntuacionesExternas(titulo)).resolves.toEqual({
      puntuaciones: PUNTUACIONES,
    });
  });

  it('degrada a null si MDBList devuelve puntuaciones fuera de escala', async () => {
    mdblistIntegration.obtenerPuntuaciones.mockResolvedValueOnce([{ fuente: 'imdb', valor: 85 }]);

    await expect(obtenerPuntuacionesExternas(siguienteTitulo())).resolves.toEqual({
      puntuaciones: null,
    });
  });
});
