import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import * as mdblistIntegration from '../integrations/mdblist.integration.js';
import * as tmdbIntegration from '../integrations/tmdb.integration.js';
import * as streamingAvailabilityIntegration from '../integrations/streamingAvailability.integration.js';
import * as disponibilidadRepository from '../repositories/disponibilidad.repository.js';
import * as fuenteDatosRepository from '../repositories/fuenteDatos.repository.js';
import * as plataformaRepository from '../repositories/plataforma.repository.js';
import * as sincronizacionRepository from '../repositories/sincronizacion.repository.js';
import * as tituloRepository from '../repositories/titulo.repository.js';
import * as authRepository from '../repositories/auth.repository.js';
import { CANTIDAD_POSTERS_DESTACADOS } from '@buscador/shared/constants';
import { MDBLIST_CONFIG } from '../config/mdblist.config.js';
import { TMDB_CONFIG } from '../config/tmdb.config.js';
import { ExternalServiceError, NotFoundError } from '../errors/index.js';
import { USUARIO } from '../test/fixtures.js';

vi.mock('../repositories/auth.repository.js');

vi.mock('../integrations/tmdb.integration.js', () => ({
  obtenerDetalle: vi.fn(),
  obtenerFicha: vi.fn(),
  listarRecomendaciones: vi.fn(),
  obtenerOfertas: vi.fn(),
  listarTendencias: vi.fn(),
}));

vi.mock('../integrations/mdblist.integration.js', () => ({
  MDBLIST_SERVICE: 'MDBList',
  estaConfigurada: () => false,
  obtenerPuntuaciones: vi.fn(),
}));

vi.mock('../repositories/plataforma.repository.js', () => ({
  listarActivas: vi.fn(),
}));

vi.mock('../integrations/streamingAvailability.integration.js', () => ({
  obtenerDeepLinks: vi.fn(),
}));

vi.mock('../repositories/titulo.repository.js', () => ({
  obtenerPorTmdbIdYTipo: vi.fn(),
  guardarDesdeTmdb: vi.fn(),
}));

vi.mock('../repositories/disponibilidad.repository.js', () => ({
  listarPorTituloYRegion: vi.fn(),
  guardarDeepLinks: vi.fn(),
}));

vi.mock('../repositories/fuenteDatos.repository.js', () => ({
  obtenerIdPorNombre: vi.fn(),
}));

vi.mock('../repositories/sincronizacion.repository.js', () => ({
  iniciar: vi.fn(),
  reservarConsultaDisponibilidad: vi.fn(),
  finalizar: vi.fn(),
}));

const detallePelicula = {
  tmdbId: 1,
  tipo: 'pelicula',
  nombre: 'Dune',
  sinopsis: 'En un futuro lejano...',
  posterUrl: 'https://image.tmdb.org/t/p/w500/dune.jpg',
  anio: 2021,
  puntuacion: 8.1,
  generosTmdb: [878, 12],
};

const detalleSerie = {
  tmdbId: 2,
  tipo: 'serie',
  nombre: 'The Office',
  sinopsis: 'Una comedia de oficina.',
  posterUrl: null,
  anio: 2005,
  puntuacion: null,
  generosTmdb: null,
};

const fichaPelicula = {
  ...detallePelicula,
  generos: ['Ciencia ficción', 'Aventura'],
  paises: ['US'],
  duracionMinutos: 155,
  temporadas: null,
  episodios: null,
  clasificacion: '13',
  equipo: [{ id: 10, nombre: 'Denis Villeneuve', funciones: ['direccion', 'guion'] }],
  reparto: [{ id: 20, nombre: 'Timothée Chalamet', personaje: 'Paul Atreides' }],
};

const fichaSerie = {
  ...detalleSerie,
  generos: ['Comedia'],
  paises: ['US'],
  duracionMinutos: 22,
  temporadas: 9,
  episodios: 201,
  clasificacion: null,
  equipo: [{ id: 30, nombre: 'Greg Daniels', funciones: ['creacion'] }],
  reparto: [],
};

const plataformasActivas = [
  {
    id: 1,
    tmdbProviderId: 8,
    nombre: 'Netflix',
    logoPath: null,
    urlHome: 'https://www.netflix.com',
  },
  {
    id: 2,
    tmdbProviderId: 119,
    nombre: 'Amazon Prime Video',
    logoPath: '/prime.jpg',
    urlHome: 'https://www.primevideo.com',
  },
  {
    id: 3,
    tmdbProviderId: 337,
    nombre: 'Disney Plus',
    logoPath: '/disney.jpg',
    urlHome: 'https://www.disneyplus.com',
  },
];

const ofertasTmdb = {
  AR: {
    enlaceTmdb: 'https://www.themoviedb.org/movie/1/watch',
    ofertas: [
      { tmdbProviderId: 8, tipoOferta: 'suscripcion', logoPath: '/netflix.jpg' },
      { tmdbProviderId: 119, tipoOferta: 'suscripcion', logoPath: '/prime.jpg' },
      { tmdbProviderId: 337, tipoOferta: 'alquiler', logoPath: '/disney.jpg' },
    ],
  },
  US: {
    enlaceTmdb: 'https://www.themoviedb.org/movie/1/watch',
    ofertas: [{ tmdbProviderId: 337, tipoOferta: 'suscripcion', logoPath: '/disney.jpg' }],
  },
};

beforeEach(() => {
  vi.clearAllMocks();
  authRepository.obtenerUsuarioPorToken.mockResolvedValue(USUARIO);
  tmdbIntegration.obtenerDetalle.mockImplementation((tipo) =>
    Promise.resolve(tipo === 'pelicula' ? detallePelicula : detalleSerie),
  );
  tmdbIntegration.obtenerFicha.mockImplementation((tipo) =>
    Promise.resolve(tipo === 'pelicula' ? fichaPelicula : fichaSerie),
  );
  tmdbIntegration.listarRecomendaciones.mockResolvedValue([]);
  tmdbIntegration.obtenerOfertas.mockResolvedValue(ofertasTmdb);
  plataformaRepository.listarActivas.mockResolvedValue(plataformasActivas);
  streamingAvailabilityIntegration.obtenerDeepLinks.mockResolvedValue([]);
  tituloRepository.obtenerPorTmdbIdYTipo.mockResolvedValue(null);
  tituloRepository.guardarDesdeTmdb.mockResolvedValue({ id: 10 });
  disponibilidadRepository.listarPorTituloYRegion.mockResolvedValue([]);
  disponibilidadRepository.guardarDeepLinks.mockResolvedValue();
  fuenteDatosRepository.obtenerIdPorNombre.mockResolvedValue(2);
  sincronizacionRepository.iniciar.mockResolvedValue({
    id: 1,
    iniciadaEn: '2026-10-20T03:00:00.000Z',
  });
  sincronizacionRepository.reservarConsultaDisponibilidad.mockResolvedValue(true);
  sincronizacionRepository.finalizar.mockResolvedValue(undefined);
});

describe('GET /api/titulos/destacados', () => {
  function poster(nombre) {
    return {
      posterUrlChica: `https://image.tmdb.org/t/p/w185/${nombre}.jpg`,
      posterUrlGrande: `https://image.tmdb.org/t/p/w342/${nombre}.jpg`,
    };
  }

  it('devuelve las URLs de los pósters sin repetir, intercalando películas y series', async () => {
    tmdbIntegration.listarTendencias.mockImplementation(({ tipo }) =>
      Promise.resolve(
        tipo === 'pelicula'
          ? [poster('peli1'), poster('peli2')]
          : [poster('serie1'), poster('peli1')],
      ),
    );

    const response = await request(createApp()).get('/api/titulos/destacados');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([poster('peli1'), poster('serie1'), poster('peli2')]);
    expect(response.headers['cache-control']).toBe(
      `public, max-age=${TMDB_CONFIG.MAX_AGE_DESTACADOS_SEGUNDOS}`,
    );
    expect(response.headers['set-cookie']).toBeUndefined();
  });

  it('si fallan las tendencias de un tipo, devuelve los pósters del otro', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    tmdbIntegration.listarTendencias.mockImplementation(({ tipo }) =>
      tipo === 'pelicula'
        ? Promise.reject(new ExternalServiceError('TMDB', new Error('sin conexión')))
        : Promise.resolve([poster('serie1')]),
    );

    const response = await request(createApp()).get('/api/titulos/destacados');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([poster('serie1')]);
    expect(consoleError).toHaveBeenCalledTimes(1);

    consoleError.mockRestore();
  });

  it('devuelve como máximo la cantidad configurada de pósters', async () => {
    tmdbIntegration.listarTendencias.mockImplementation(({ tipo }) =>
      Promise.resolve(
        Array.from({ length: CANTIDAD_POSTERS_DESTACADOS }, (_, indice) =>
          poster(`${tipo}${indice}`),
        ),
      ),
    );

    const response = await request(createApp()).get('/api/titulos/destacados');

    expect(response.body.data).toHaveLength(CANTIDAD_POSTERS_DESTACADOS);
  });

  it('responde 502 cuando TMDB falla', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    tmdbIntegration.listarTendencias.mockRejectedValue(
      new ExternalServiceError('TMDB', new Error('sin conexión')),
    );

    const response = await request(createApp()).get('/api/titulos/destacados');

    expect(response.status).toBe(502);
    expect(response.body.error.code).toBe('EXTERNAL_SERVICE');

    consoleError.mockRestore();
  });

  it('responde 429 cuando una IP supera el límite de consultas de destacados', async () => {
    tmdbIntegration.listarTendencias.mockResolvedValue([]);
    const app = createApp();
    let response;
    for (let intento = 0; intento <= TMDB_CONFIG.RATE_LIMIT_DESTACADOS.maxRequests; intento += 1) {
      response = await request(app).get('/api/titulos/destacados');
    }

    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('GET /api/titulos/:tipo/:tmdbId', () => {
  it('devuelve la ficha completa de una película', async () => {
    const response = await request(createApp()).get('/api/titulos/pelicula/1');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: fichaPelicula });
    expect(tmdbIntegration.obtenerFicha).toHaveBeenCalledWith('pelicula', 1);
  });

  it('devuelve la ficha completa de una serie', async () => {
    const response = await request(createApp()).get('/api/titulos/serie/2');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: fichaSerie });
    expect(tmdbIntegration.obtenerFicha).toHaveBeenCalledWith('serie', 2);
  });

  it('no envía campos internos que no están en el esquema de la ficha', async () => {
    tmdbIntegration.obtenerFicha.mockResolvedValueOnce({ ...fichaPelicula, apiKey: 'secreta' });

    const response = await request(createApp()).get('/api/titulos/pelicula/1');

    expect(response.status).toBe(200);
    expect(response.body.data).not.toHaveProperty('apiKey');
  });

  it('responde 400 cuando los parámetros no son válidos', async () => {
    const response = await request(createApp()).get('/api/titulos/documental/no-es-un-id');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'tipo' }),
        expect.objectContaining({ field: 'tmdbId' }),
      ]),
    );
    expect(tmdbIntegration.obtenerFicha).not.toHaveBeenCalled();
  });

  it('responde 400 cuando el identificador no es un entero positivo', async () => {
    const response = await request(createApp()).get('/api/titulos/pelicula/1.5');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION');
    expect(tmdbIntegration.obtenerFicha).not.toHaveBeenCalled();
  });

  it('responde 502 cuando TMDB falla', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    tmdbIntegration.obtenerFicha.mockRejectedValueOnce(
      new ExternalServiceError('TMDB', new Error('sin conexión')),
    );

    const response = await request(createApp()).get('/api/titulos/pelicula/1');

    expect(response.status).toBe(502);
    expect(response.body).toEqual({
      error: {
        code: 'EXTERNAL_SERVICE',
        message: 'No se pudo consultar TMDB',
      },
    });

    consoleError.mockRestore();
  });

  it('responde 404 cuando TMDB no encuentra el título', async () => {
    tmdbIntegration.obtenerFicha.mockRejectedValueOnce(
      new NotFoundError('No se encontró el título solicitado'),
    );

    const response = await request(createApp()).get('/api/titulos/pelicula/999');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'No se encontró el título solicitado',
      },
    });
  });

  it('responde 502 cuando TMDB devuelve una estructura inválida', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    tmdbIntegration.obtenerFicha.mockResolvedValueOnce({ id: 1 });

    const response = await request(createApp()).get('/api/titulos/pelicula/1');

    expect(response.status).toBe(502);
    expect(response.body).toEqual({
      error: {
        code: 'EXTERNAL_SERVICE',
        message: 'No se pudo consultar TMDB',
      },
    });

    consoleError.mockRestore();
  });

  it('responde 429 cuando una IP supera el límite de consultas de detalle', async () => {
    const app = createApp();
    let response;
    for (let intento = 0; intento <= TMDB_CONFIG.RATE_LIMIT_DETALLE.maxRequests; intento += 1) {
      response = await request(app).get(`/api/titulos/pelicula/${intento + 100}`);
    }

    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('GET /api/titulos/:tipo/:tmdbId/puntuaciones', () => {
  it('responde sin puntuaciones externas y sin consultar MDBList cuando falta la clave', async () => {
    const response = await request(createApp()).get('/api/titulos/pelicula/1/puntuaciones');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { puntuaciones: null } });
    expect(mdblistIntegration.obtenerPuntuaciones).not.toHaveBeenCalled();
  });

  it('responde 404 sin consultar MDBList cuando el título no existe en TMDB', async () => {
    tmdbIntegration.obtenerFicha.mockRejectedValueOnce(
      new NotFoundError('No se encontró el título solicitado'),
    );

    const response = await request(createApp()).get('/api/titulos/pelicula/999/puntuaciones');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(mdblistIntegration.obtenerPuntuaciones).not.toHaveBeenCalled();
  });

  it('responde 400 cuando los parámetros no son válidos', async () => {
    const response = await request(createApp()).get('/api/titulos/documental/x/puntuaciones');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION');
    expect(tmdbIntegration.obtenerFicha).not.toHaveBeenCalled();
  });

  it('responde 429 cuando una IP supera el límite de consultas de puntuaciones', async () => {
    const app = createApp();
    let response;
    for (
      let intento = 0;
      intento <= MDBLIST_CONFIG.RATE_LIMIT_PUNTUACIONES.maxRequests;
      intento += 1
    ) {
      response = await request(app).get(`/api/titulos/pelicula/${intento + 100}/puntuaciones`);
    }

    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('RATE_LIMITED');
  });

  it('responde 429 cuando una IP supera el límite diario aunque no supere el de cada minuto', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      const app = createApp();
      const limiteDiario = MDBLIST_CONFIG.RATE_LIMIT_PUNTUACIONES_DIARIO.maxRequests;
      const limitePorMinuto = MDBLIST_CONFIG.RATE_LIMIT_PUNTUACIONES.maxRequests;
      let response;
      for (let intento = 0; intento <= limiteDiario; intento += 1) {
        if (intento % limitePorMinuto === 0) {
          vi.setSystemTime(Date.now() + MDBLIST_CONFIG.RATE_LIMIT_PUNTUACIONES.windowMs + 1000);
        }
        response = await request(app).get(`/api/titulos/pelicula/${intento + 500}/puntuaciones`);
        if (response.status === 429) {
          break;
        }
      }

      expect(response.status).toBe(429);
      expect(response.headers['ratelimit-limit']).toBe(String(limiteDiario));
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('GET /api/titulos/:tipo/:tmdbId/similares', () => {
  const similar = {
    tmdbId: 5,
    tipo: 'pelicula',
    nombre: 'Interstellar',
    anio: 2014,
    posterUrl: 'https://image.tmdb.org/t/p/w500/interstellar.jpg',
    puntuacion: 8.4,
  };

  it('devuelve los similares con las plataformas de suscripción de la región pedida', async () => {
    tmdbIntegration.listarRecomendaciones.mockResolvedValue([similar]);

    const response = await request(createApp()).get('/api/titulos/pelicula/1/similares?region=AR');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      titulos: [
        {
          ...similar,
          plataformas: [
            { id: 1, tmdbProviderId: 8, nombre: 'Netflix', logoPath: '/netflix.jpg' },
            { id: 2, tmdbProviderId: 119, nombre: 'Amazon Prime Video', logoPath: '/prime.jpg' },
          ],
        },
      ],
      verificacionIncompleta: false,
    });
    expect(tmdbIntegration.listarRecomendaciones).toHaveBeenCalledWith({
      tipo: 'pelicula',
      tmdbId: 1,
    });
  });

  it('devuelve el similar sin plataformas y avisa la verificación incompleta si fallan sus ofertas', async () => {
    tmdbIntegration.listarRecomendaciones.mockResolvedValue([similar]);
    tmdbIntegration.obtenerOfertas.mockRejectedValue(
      new ExternalServiceError('TMDB', new Error('sin conexión')),
    );

    const response = await request(createApp()).get('/api/titulos/pelicula/1/similares');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      titulos: [{ ...similar, plataformas: [] }],
      verificacionIncompleta: true,
    });
  });

  it('responde 404 cuando TMDB no encuentra el título', async () => {
    tmdbIntegration.listarRecomendaciones.mockRejectedValueOnce(
      new NotFoundError('No se encontró el título solicitado'),
    );

    const response = await request(createApp()).get('/api/titulos/pelicula/999/similares');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('responde 400 si el código de región no es válido', async () => {
    const response = await request(createApp()).get(
      '/api/titulos/pelicula/1/similares?region=argentina',
    );

    expect(response.status).toBe(400);
    expect(tmdbIntegration.listarRecomendaciones).not.toHaveBeenCalled();
  });

  it('responde 502 cuando TMDB devuelve una estructura inválida', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    tmdbIntegration.listarRecomendaciones.mockResolvedValue({ results: 'no es una lista' });

    const response = await request(createApp()).get('/api/titulos/pelicula/1/similares');

    expect(response.status).toBe(502);
    expect(response.body.error.code).toBe('EXTERNAL_SERVICE');

    consoleError.mockRestore();
  });

  it('responde 429 cuando una IP supera el límite de consultas de similares', async () => {
    const app = createApp();
    let response;
    for (let intento = 0; intento <= TMDB_CONFIG.RATE_LIMIT_SIMILARES.maxRequests; intento += 1) {
      response = await request(app).get(`/api/titulos/pelicula/${intento + 100}/similares`);
    }

    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('GET /api/titulos/:tipo/:tmdbId/disponibilidad', () => {
  it('devuelve las plataformas disponibles para la región detectada por defecto (AR)', async () => {
    const response = await request(createApp()).get('/api/titulos/pelicula/1/disponibilidad');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        region: 'AR',
        ofertas: [
          {
            tipoOferta: 'suscripcion',
            plataformas: [
              {
                id: 1,
                tmdbProviderId: 8,
                nombre: 'Netflix',
                logoPath: '/netflix.jpg',
                urlHome: 'https://www.netflix.com',
                deepLink: null,
                audios: [],
                subtitulos: [],
              },
              {
                id: 2,
                tmdbProviderId: 119,
                nombre: 'Amazon Prime Video',
                logoPath: '/prime.jpg',
                urlHome: 'https://www.primevideo.com',
                deepLink: null,
                audios: [],
                subtitulos: [],
              },
            ],
          },
        ],
        enlaceTmdb: 'https://www.themoviedb.org/movie/1/watch',
      },
    });
    expect(tmdbIntegration.obtenerOfertas).toHaveBeenCalledWith({ tipo: 'pelicula', tmdbId: 1 });
  });

  it('permite consultar la disponibilidad para una región específica', async () => {
    const response = await request(createApp()).get(
      '/api/titulos/serie/2/disponibilidad?region=US',
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        region: 'US',
        ofertas: [
          {
            tipoOferta: 'suscripcion',
            plataformas: [
              {
                id: 3,
                tmdbProviderId: 337,
                nombre: 'Disney Plus',
                logoPath: '/disney.jpg',
                urlHome: 'https://www.disneyplus.com',
                deepLink: null,
                audios: [],
                subtitulos: [],
              },
            ],
          },
        ],
        enlaceTmdb: 'https://www.themoviedb.org/movie/1/watch',
      },
    });
    expect(tmdbIntegration.obtenerOfertas).toHaveBeenCalledWith({ tipo: 'serie', tmdbId: 2 });
  });

  it('devuelve lista vacía si el título no está disponible en la región solicitada', async () => {
    const response = await request(createApp()).get(
      '/api/titulos/pelicula/1/disponibilidad?region=ES',
    );

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        region: 'ES',
        ofertas: [],
        enlaceTmdb: null,
      },
    });
  });

  it('responde 400 si el parámetro tipo no es válido', async () => {
    const response = await request(createApp()).get('/api/titulos/novela/1/disponibilidad');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION');
  });

  it('responde 400 si el código de región no es válido', async () => {
    const response = await request(createApp()).get(
      '/api/titulos/pelicula/1/disponibilidad?region=argentina',
    );

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION');
  });

  it('devuelve lista vacía cuando TMDB no tiene ofertas del título', async () => {
    tmdbIntegration.obtenerOfertas.mockResolvedValueOnce({});

    const response = await request(createApp()).get('/api/titulos/pelicula/999/disponibilidad');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: { region: 'AR', ofertas: [], enlaceTmdb: null },
    });
  });

  it('separa las plataformas según la modalidad de oferta', async () => {
    tmdbIntegration.obtenerOfertas.mockResolvedValueOnce({
      AR: {
        enlaceTmdb: null,
        ofertas: [
          { tmdbProviderId: 8, tipoOferta: 'suscripcion', logoPath: null },
          { tmdbProviderId: 337, tipoOferta: 'con_anuncios', logoPath: '/disney.jpg' },
        ],
      },
    });

    const response = await request(createApp()).get('/api/titulos/pelicula/1/disponibilidad');

    expect(response.status).toBe(200);
    expect(response.body.data.ofertas).toEqual([
      {
        tipoOferta: 'suscripcion',
        plataformas: [expect.objectContaining({ id: 1, nombre: 'Netflix' })],
      },
      {
        tipoOferta: 'con_anuncios',
        plataformas: [expect.objectContaining({ id: 3, nombre: 'Disney Plus' })],
      },
    ]);
  });

  it('incluye el deep link y los idiomas de cada plataforma en su oferta', async () => {
    const enlaceNetflix = 'https://www.netflix.com/title/50';
    streamingAvailabilityIntegration.obtenerDeepLinks.mockResolvedValueOnce([
      {
        servicio: 'netflix',
        tipoOferta: 'suscripcion',
        deepLink: enlaceNetflix,
        audios: ['es', 'en'],
        subtitulos: ['es'],
      },
    ]);

    const response = await request(createApp()).get('/api/titulos/pelicula/50/disponibilidad');

    expect(response.status).toBe(200);
    expect(response.body.data.ofertas[0].plataformas).toEqual([
      expect.objectContaining({
        nombre: 'Netflix',
        deepLink: enlaceNetflix,
        audios: ['es', 'en'],
        subtitulos: ['es'],
      }),
      expect.objectContaining({
        nombre: 'Amazon Prime Video',
        deepLink: null,
        audios: [],
        subtitulos: [],
      }),
    ]);
    expect(streamingAvailabilityIntegration.obtenerDeepLinks).toHaveBeenCalledWith({
      tipo: 'pelicula',
      tmdbId: 50,
      region: 'AR',
    });
  });

  it('sigue mostrando la disponibilidad e indica que los idiomas no están disponibles si Streaming Availability falla o alcanza el límite', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    streamingAvailabilityIntegration.obtenerDeepLinks.mockRejectedValueOnce(
      new ExternalServiceError('Streaming Availability', new Error('HTTP 429')),
    );

    const response = await request(createApp()).get('/api/titulos/pelicula/51/disponibilidad');

    expect(response.status).toBe(200);
    expect(response.body.data.ofertas[0].plataformas).toEqual([
      expect.objectContaining({
        nombre: 'Netflix',
        deepLink: null,
        audios: null,
        subtitulos: null,
      }),
      expect.objectContaining({
        nombre: 'Amazon Prime Video',
        deepLink: null,
        audios: null,
        subtitulos: null,
      }),
    ]);

    consoleError.mockRestore();
  });

  it('responde 502 cuando la integración con TMDB falla', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    tmdbIntegration.obtenerOfertas.mockRejectedValueOnce(
      new ExternalServiceError('TMDB', new Error('timeout')),
    );

    const response = await request(createApp()).get('/api/titulos/pelicula/1/disponibilidad');

    expect(response.status).toBe(502);
    expect(response.body.error.code).toBe('EXTERNAL_SERVICE');

    consoleError.mockRestore();
  });

  it('responde 429 cuando una IP supera el límite de consultas de disponibilidad', async () => {
    const app = createApp();
    let response;
    for (let intento = 0; intento <= 30; intento += 1) {
      response = await request(app).get('/api/titulos/pelicula/1/disponibilidad');
      if (response.status === 429) {
        break;
      }
    }

    expect(response.status).toBe(429);
    expect(response.body.error.code).toBe('RATE_LIMITED');
    expect(response.headers['retry-after']).toBeDefined();
  });
});

const COOKIE_SESION = 'access_token=access-de-prueba';

describe('GET /api/titulos/:tipo/:tmdbId/disponibilidad/comparacion', () => {
  it('responde 401 cuando la persona no inició sesión y no consulta fuentes externas (Escenario 6)', async () => {
    const response = await request(createApp()).get(
      '/api/titulos/pelicula/1/disponibilidad/comparacion?regiones=US,ES',
    );

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
    expect(tmdbIntegration.obtenerOfertas).not.toHaveBeenCalled();
  });

  it('devuelve la disponibilidad comparada en varias regiones válidas (Escenario 1)', async () => {
    const response = await request(createApp())
      .get('/api/titulos/pelicula/1/disponibilidad/comparacion?regiones=AR,US')
      .set('Cookie', COOKIE_SESION);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        regiones: [
          {
            region: 'AR',
            enlaceTmdb: 'https://www.themoviedb.org/movie/1/watch',
            ofertas: [
              {
                tipoOferta: 'suscripcion',
                plataformas: [
                  expect.objectContaining({ id: 1, nombre: 'Netflix', deepLink: null }),
                  expect.objectContaining({ id: 2, nombre: 'Amazon Prime Video', deepLink: null }),
                ],
              },
            ],
          },
          {
            region: 'US',
            enlaceTmdb: 'https://www.themoviedb.org/movie/1/watch',
            ofertas: [
              {
                tipoOferta: 'suscripcion',
                plataformas: [
                  expect.objectContaining({ id: 3, nombre: 'Disney Plus', deepLink: null }),
                ],
              },
            ],
          },
        ],
        regionesFallidas: [],
      },
    });
    expect(tmdbIntegration.obtenerOfertas).toHaveBeenCalledTimes(1);
  });

  it('usa solo los deep links guardados sin reservar cupo ni consultar Streaming Availability', async () => {
    const enlaceNetflix = 'https://www.netflix.com/title/80100172';
    tituloRepository.obtenerPorTmdbIdYTipo.mockResolvedValue({ id: 10 });
    disponibilidadRepository.listarPorTituloYRegion.mockImplementation(async (_tituloId, region) =>
      region === 'AR'
        ? [
            {
              plataformaId: 1,
              tipoOferta: 'suscripcion',
              deepLink: enlaceNetflix,
              verificadaEn: new Date(),
            },
          ]
        : [],
    );

    const response = await request(createApp())
      .get('/api/titulos/pelicula/1/disponibilidad/comparacion?regiones=AR,US')
      .set('Cookie', COOKIE_SESION);

    expect(response.status).toBe(200);
    const [ar, us] = response.body.data.regiones;
    expect(ar.ofertas[0].plataformas).toEqual([
      expect.objectContaining({ nombre: 'Netflix', deepLink: enlaceNetflix }),
      expect.objectContaining({ nombre: 'Amazon Prime Video', deepLink: null }),
    ]);
    expect(us.ofertas[0].plataformas).toEqual([
      expect.objectContaining({ nombre: 'Disney Plus', deepLink: null }),
    ]);
    expect(streamingAvailabilityIntegration.obtenerDeepLinks).not.toHaveBeenCalled();
    expect(sincronizacionRepository.reservarConsultaDisponibilidad).not.toHaveBeenCalled();
  });

  it('identifica las regiones consultadas sin ofertas cuando no hay disponibilidad (Escenario 2)', async () => {
    const response = await request(createApp())
      .get('/api/titulos/pelicula/1/disponibilidad/comparacion?regiones=ES,MX')
      .set('Cookie', COOKIE_SESION);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      data: {
        regiones: [
          { region: 'ES', ofertas: [], enlaceTmdb: null },
          { region: 'MX', ofertas: [], enlaceTmdb: null },
        ],
        regionesFallidas: [],
      },
    });
  });

  it('rechaza códigos de región mal formados o no soportados con 400 (Escenario 3)', async () => {
    const response = await request(createApp())
      .get('/api/titulos/pelicula/1/disponibilidad/comparacion?regiones=US,ZZ')
      .set('Cookie', COOKIE_SESION);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION');
    expect(tmdbIntegration.obtenerOfertas).not.toHaveBeenCalled();
  });

  it('rechaza cuando la solicitud supera el máximo de regiones permitido (Escenario 4)', async () => {
    const response = await request(createApp())
      .get('/api/titulos/pelicula/1/disponibilidad/comparacion?regiones=AR,BR,CL,CO,MX,US')
      .set('Cookie', COOKIE_SESION);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION');
    expect(tmdbIntegration.obtenerOfertas).not.toHaveBeenCalled();
  });

  it('conserva los resultados confirmados e identifica la región fallida ante un fallo parcial (Escenario 5)', async () => {
    tmdbIntegration.obtenerOfertas.mockResolvedValueOnce({
      US: ofertasTmdb.US,
      BR: ofertasTmdb.AR,
    });
    tituloRepository.obtenerPorTmdbIdYTipo.mockResolvedValue({ id: 10 });
    disponibilidadRepository.listarPorTituloYRegion.mockImplementation(
      async (_tituloId, region) => {
        if (region === 'BR') {
          throw new Error('Fallo al leer disponibilidad en BR');
        }
        return [];
      },
    );

    const response = await request(createApp())
      .get('/api/titulos/pelicula/55/disponibilidad/comparacion?regiones=US,BR')
      .set('Cookie', COOKIE_SESION);

    expect(response.status).toBe(200);
    expect(response.body.data.regiones).toHaveLength(1);
    expect(response.body.data.regiones[0].region).toBe('US');
    expect(response.body.data.regionesFallidas).toEqual(['BR']);
  });

  it('deduplica regiones repetidas en la consulta y devuelve una única entrada (Escenario 7)', async () => {
    const response = await request(createApp())
      .get('/api/titulos/pelicula/1/disponibilidad/comparacion?regiones=US,US')
      .set('Cookie', COOKIE_SESION);

    expect(response.status).toBe(200);
    expect(response.body.data.regiones).toHaveLength(1);
    expect(response.body.data.regiones[0].region).toBe('US');
    expect(tmdbIntegration.obtenerOfertas).toHaveBeenCalledTimes(1);
  });
});
