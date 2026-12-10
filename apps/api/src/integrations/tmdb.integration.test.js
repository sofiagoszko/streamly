import { afterEach, describe, expect, it, vi } from 'vitest';
import { TIPO_TITULO } from '@buscador/shared/constants';

const envMock = vi.hoisted(() => ({ env: { TMDB_API_KEY: 'clave-prueba' } }));

vi.mock('../config/env.config.js', () => envMock);

import {
  buscarPersonas,
  buscarTitulosPorTexto,
  descubrirTitulos,
  listarGenerosPorTipo,
  listarTendencias,
  obtenerCreditosCombinados,
  obtenerCreditosPersona,
  listarRecomendaciones,
  obtenerDetalle,
  obtenerFicha,
  obtenerOfertas,
  obtenerPersona,
} from './tmdb.integration.js';
import { env } from '../config/env.config.js';
import { TMDB_CONFIG } from '../config/tmdb.config.js';

afterEach(() => {
  vi.unstubAllGlobals();
  env.TMDB_API_KEY = 'clave-prueba';
});

function respuestaFetch(body) {
  return { ok: true, json: async () => body };
}

describe('llamadas de búsqueda a TMDB', () => {
  it('normaliza una búsqueda de películas y envía el año específico', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      respuestaFetch({
        page: 2,
        results: [
          {
            id: 1,
            title: 'Dune',
            genre_ids: [878],
            release_date: '2021-10-22',
            poster_path: '/dune.jpg',
            vote_average: 8.1,
            popularity: 100,
          },
        ],
        total_results: 1,
        total_pages: 2,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const respuesta = await buscarTitulosPorTexto({
      tipo: TIPO_TITULO.PELICULA,
      q: 'dune transporte',
      anio: 2021,
      pagina: 2,
    });
    const [url] = fetchMock.mock.calls[0];

    expect(url.pathname).toBe('/3/search/movie');
    expect(url.searchParams.get('query')).toBe('dune transporte');
    expect(url.searchParams.get('primary_release_year')).toBe('2021');
    expect(url.searchParams.get('year')).toBeNull();
    expect(respuesta.resultados[0]).toMatchObject({
      tmdbId: 1,
      tipo: 'pelicula',
      nombre: 'Dune',
      generoIds: [878],
      fecha: '2021-10-22',
      posterUrl: 'https://image.tmdb.org/t/p/w500/dune.jpg',
      puntuacion: 8.1,
      relevancia: 100,
    });
  });

  it('envía los IDs equivalentes de género como alternativas en discover', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      respuestaFetch({
        page: 1,
        results: [],
        total_results: 0,
        total_pages: 0,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await descubrirTitulos({
      tipo: TIPO_TITULO.PELICULA,
      generoIds: [28, 12],
      pagina: 1,
    });

    const [url] = fetchMock.mock.calls[0];
    expect(url.pathname).toBe('/3/discover/movie');
    expect(url.searchParams.get('with_genres')).toBe('28|12');
    expect(url.searchParams.has('query')).toBe(false);
    expect(url.searchParams.has('without_genres')).toBe(false);
    expect(url.searchParams.has('vote_average.gte')).toBe(false);
    expect(url.searchParams.has('vote_count.gte')).toBe(false);
  });

  it('descubre series excluyendo géneros y con puntuación y votos mínimos', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        respuestaFetch({ page: 2, results: [], total_results: 0, total_pages: 0 }),
      );
    vi.stubGlobal('fetch', fetchMock);

    await descubrirTitulos({
      tipo: TIPO_TITULO.SERIE,
      generoIds: [35],
      generosExcluidos: [10764, 10767],
      puntuacionMinima: 6.5,
      votosMinimos: 100,
      pagina: 2,
    });

    const [url] = fetchMock.mock.calls[0];
    expect(url.pathname).toBe('/3/discover/tv');
    expect(url.searchParams.get('with_genres')).toBe('35');
    expect(url.searchParams.get('without_genres')).toBe('10764,10767');
    expect(url.searchParams.get('vote_average.gte')).toBe('6.5');
    expect(url.searchParams.get('vote_count.gte')).toBe('100');
    expect(url.searchParams.get('page')).toBe('2');
  });

  it('normaliza personas, créditos y géneros sin elegir roles en la integración', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        respuestaFetch({
          total_pages: 1,
          results: [
            {
              id: 6193,
              name: 'Leonardo DiCaprio',
              profile_path: '/leo.jpg',
              known_for_department: 'Acting',
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        respuestaFetch({
          cast: [
            {
              id: 1,
              title: 'Película',
              genre_ids: [18],
              release_date: '2021-01-01',
              popularity: 8,
            },
          ],
          crew: [],
        }),
      )
      .mockResolvedValueOnce(
        respuestaFetch({ cast: [{ id: 1 }], crew: [{ id: 2, job: 'Director' }] }),
      )
      .mockResolvedValueOnce(respuestaFetch({ genres: [{ id: 18, name: 'Drama' }] }))
      .mockResolvedValueOnce(
        respuestaFetch({
          id: 6193,
          name: 'Leonardo DiCaprio',
          profile_path: '/leo.jpg',
          known_for_department: 'Acting',
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    await expect(buscarPersonas({ q: 'Leo único', pagina: 1 })).resolves.toMatchObject({
      resultados: [
        {
          id: 6193,
          nombre: 'Leonardo DiCaprio',
          fotoUrl: 'https://image.tmdb.org/t/p/w185/leo.jpg',
          departamentoConocido: 'Acting',
        },
      ],
      totalPaginas: 1,
    });
    await expect(
      obtenerCreditosPersona({ personaId: 6193, tipo: TIPO_TITULO.PELICULA }),
    ).resolves.toMatchObject({ cast: [{ tmdbId: 1, puesto: undefined }], crew: [] });
    await expect(obtenerCreditosCombinados({ personaId: 6193 })).resolves.toEqual({
      cast: [{ id: 1 }],
      crew: [{ id: 2, job: 'Director' }],
    });
    await expect(listarGenerosPorTipo(TIPO_TITULO.PELICULA)).resolves.toEqual([
      { id: 18, nombre: 'Drama' },
    ]);
    await expect(obtenerPersona({ personaId: 6193 })).resolves.toMatchObject({
      id: 6193,
      nombre: 'Leonardo DiCaprio',
    });
    expect(fetchMock.mock.calls.map(([url]) => new URL(url).pathname)).toEqual([
      '/3/search/person',
      '/3/person/6193/movie_credits',
      '/3/person/6193/combined_credits',
      '/3/genre/movie/list',
      '/3/person/6193',
    ]);
  });

  it('convierte errores HTTP y respuestas JSON inválidas en errores externos', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    await expect(
      buscarTitulosPorTexto({ tipo: TIPO_TITULO.PELICULA, q: 'error 503', pagina: 1 }),
    ).rejects.toMatchObject({ code: 'EXTERNAL_SERVICE', status: 502 });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => {
          throw new SyntaxError('JSON inválido');
        },
      }),
    );
    await expect(
      buscarTitulosPorTexto({ tipo: TIPO_TITULO.PELICULA, q: 'error json', pagina: 1 }),
    ).rejects.toMatchObject({ code: 'EXTERNAL_SERVICE', status: 502 });
  });

  it('falla si no está configurada la clave de TMDB', async () => {
    env.TMDB_API_KEY = undefined;
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      buscarTitulosPorTexto({ tipo: TIPO_TITULO.PELICULA, q: 'sin clave', pagina: 1 }),
    ).rejects.toMatchObject({ code: 'EXTERNAL_SERVICE', status: 502 });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('detalle y disponibilidad de TMDB', () => {
  it('normaliza el detalle de una película', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      respuestaFetch({
        id: 1,
        title: 'Dune',
        overview: 'En un futuro lejano...',
        release_date: '2021-10-22',
        poster_path: '/dune.jpg',
        vote_average: 8.1,
        genres: [
          { id: 878, name: 'Ciencia ficción' },
          { id: 12, name: 'Aventura' },
        ],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(obtenerDetalle(TIPO_TITULO.PELICULA, 1)).resolves.toEqual({
      tmdbId: 1,
      tipo: 'pelicula',
      nombre: 'Dune',
      sinopsis: 'En un futuro lejano...',
      posterUrl: 'https://image.tmdb.org/t/p/w500/dune.jpg',
      anio: 2021,
      puntuacion: 8.1,
      generosTmdb: [878, 12],
    });
    expect(new URL(fetchMock.mock.calls[0][0]).pathname).toBe('/3/movie/1');
  });

  it.each([
    ['sin géneros', 2, {}],
    ['con géneros sin id válido', 3, { genres: [{ name: 'Drama' }, { id: '18' }, null] }],
  ])('devuelve una lista vacía de géneros %s', async (_caso, tmdbId, generos) => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(respuestaFetch({ id: tmdbId, title: 'Dune', ...generos })),
    );

    await expect(obtenerDetalle(TIPO_TITULO.PELICULA, tmdbId)).resolves.toMatchObject({
      generosTmdb: [],
    });
  });

  it('lista las tendencias de la semana con solo las URLs del póster y las cachea por tipo', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      respuestaFetch({
        results: [
          { id: 1, title: 'Dune', poster_path: '/dune.jpg' },
          { id: 2, title: 'Sin póster', poster_path: null },
        ],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(listarTendencias({ tipo: TIPO_TITULO.SERIE })).resolves.toEqual([
      {
        posterUrlChica: 'https://image.tmdb.org/t/p/w185/dune.jpg',
        posterUrlGrande: 'https://image.tmdb.org/t/p/w342/dune.jpg',
      },
    ]);
    await listarTendencias({ tipo: TIPO_TITULO.SERIE });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe('/3/trending/tv/week');
    expect(url.searchParams.get('language')).toBe('es-AR');
  });

  it('descarta de las tendencias las rutas de póster con un formato inesperado', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        respuestaFetch({
          results: [
            { poster_path: '/valido.jpg' },
            { poster_path: 'https://otro.sitio/x.jpg' },
            { poster_path: '/../x.jpg' },
            { poster_path: '/script.svg' },
          ],
        }),
      ),
    );

    const tendencias = await listarTendencias({ tipo: TIPO_TITULO.PELICULA });

    expect(tendencias.map(({ posterUrlGrande }) => posterUrlGrande)).toEqual([
      'https://image.tmdb.org/t/p/w342/valido.jpg',
    ]);
  });

  it('usa la caché para el detalle del mismo título', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuestaFetch({ id: 4, title: 'Arrival' }));
    vi.stubGlobal('fetch', fetchMock);

    await obtenerDetalle(TIPO_TITULO.PELICULA, 4);
    await expect(obtenerDetalle(TIPO_TITULO.PELICULA, 4)).resolves.toMatchObject({
      nombre: 'Arrival',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('convierte un 404 del endpoint de detalle en un recurso no encontrado sin cachearlo', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 404 });
    vi.stubGlobal('fetch', fetchMock);

    await expect(obtenerDetalle(TIPO_TITULO.SERIE, 999)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
    });
    await expect(obtenerDetalle(TIPO_TITULO.SERIE, 999)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('agrupa ofertas regionales y usa la caché para el mismo título', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      respuestaFetch({
        results: {
          AR: {
            link: 'https://www.themoviedb.org/movie/7/watch',
            flatrate: [{ provider_id: 8, logo_path: '/netflix.jpg' }],
          },
        },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const primera = await obtenerOfertas({ tipo: TIPO_TITULO.PELICULA, tmdbId: 7 });
    const segunda = await obtenerOfertas({ tipo: TIPO_TITULO.PELICULA, tmdbId: 7 });

    expect(primera.AR.ofertas).toEqual([
      { tmdbProviderId: 8, tipoOferta: 'suscripcion', logoPath: '/netflix.jpg' },
    ]);
    expect(segunda).toEqual(primera);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

describe('ficha y recomendaciones de TMDB', () => {
  const peliculaConCreditos = {
    id: 20,
    title: 'Dune',
    overview: 'En un futuro lejano...',
    release_date: '2021-10-22',
    poster_path: '/dune.jpg',
    vote_average: 8.1,
    runtime: 155,
    genres: [
      { id: 878, name: 'Ciencia ficción' },
      { id: 12, name: 'Aventura' },
    ],
    production_countries: [{ iso_3166_1: 'US' }, { iso_3166_1: 'CA' }, { iso_3166_1: 'xx' }],
    release_dates: {
      results: [
        { iso_3166_1: 'US', release_dates: [{ certification: 'PG-13' }] },
        { iso_3166_1: 'AR', release_dates: [{ certification: '' }, { certification: '13' }] },
      ],
    },
    credits: {
      cast: [
        { id: 1, name: 'Timothée Chalamet', character: 'Paul Atreides' },
        { id: 2, name: 'Zendaya', character: '' },
        { id: null, name: 'Sin id', character: 'X' },
      ],
      crew: [
        { id: 10, name: 'Denis Villeneuve', job: 'Director' },
        { id: 10, name: 'Denis Villeneuve', job: 'Screenplay' },
        { id: 11, name: 'Hans Zimmer', job: 'Original Music Composer' },
        { id: 12, name: 'Persona rara', job: 'constructor' },
      ],
    },
  };

  it('normaliza la ficha de una película con un solo request y elige la clasificación de AR', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuestaFetch(peliculaConCreditos));
    vi.stubGlobal('fetch', fetchMock);

    await expect(obtenerFicha(TIPO_TITULO.PELICULA, 20)).resolves.toEqual({
      tmdbId: 20,
      tipo: 'pelicula',
      nombre: 'Dune',
      sinopsis: 'En un futuro lejano...',
      posterUrl: 'https://image.tmdb.org/t/p/w500/dune.jpg',
      anio: 2021,
      puntuacion: 8.1,
      generosTmdb: [878, 12],
      generos: ['Ciencia ficción', 'Aventura'],
      paises: ['US', 'CA'],
      duracionMinutos: 155,
      temporadas: null,
      episodios: null,
      clasificacion: '13',
      equipo: [{ id: 10, nombre: 'Denis Villeneuve', funciones: ['direccion', 'guion'] }],
      reparto: [
        { id: 1, nombre: 'Timothée Chalamet', personaje: 'Paul Atreides' },
        { id: 2, nombre: 'Zendaya', personaje: null },
      ],
    });

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe('/3/movie/20');
    expect(url.searchParams.get('append_to_response')).toBe('credits,release_dates');
  });

  it('deja en la caché del detalle lo que consultó para la ficha', async () => {
    const fetchMock = vi.fn().mockResolvedValue(respuestaFetch({ ...peliculaConCreditos, id: 21 }));
    vi.stubGlobal('fetch', fetchMock);

    await obtenerFicha(TIPO_TITULO.PELICULA, 21);
    await expect(obtenerDetalle(TIPO_TITULO.PELICULA, 21)).resolves.toMatchObject({
      nombre: 'Dune',
      generosTmdb: [878, 12],
    });

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('normaliza la ficha de una serie con creadores, duración por episodio y clasificación de US si falta AR', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      respuestaFetch({
        id: 22,
        name: 'Marea alta',
        first_air_date: '2024-03-01',
        episode_run_time: [],
        last_episode_to_air: { runtime: 52 },
        number_of_seasons: 3,
        number_of_episodes: 24,
        origin_country: ['AR'],
        genres: [{ id: 18, name: 'Drama' }],
        created_by: [{ id: 40, name: 'Lucía Ferraro' }],
        content_ratings: { results: [{ iso_3166_1: 'US', rating: 'TV-14' }] },
        aggregate_credits: {
          cast: [{ id: 41, name: 'Actriz', roles: [{ character: 'Marina' }] }],
          crew: [{ id: 40, name: 'Lucía Ferraro', jobs: [{ job: 'Director' }] }],
        },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(obtenerFicha(TIPO_TITULO.SERIE, 22)).resolves.toMatchObject({
      duracionMinutos: 52,
      temporadas: 3,
      episodios: 24,
      paises: ['AR'],
      clasificacion: 'TV-14',
      equipo: [{ id: 40, nombre: 'Lucía Ferraro', funciones: ['creacion', 'direccion'] }],
      reparto: [{ id: 41, nombre: 'Actriz', personaje: 'Marina' }],
    });
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe('/3/tv/22');
    expect(url.searchParams.get('append_to_response')).toBe('aggregate_credits,content_ratings');
  });

  it('deja la ficha sin clasificación ni créditos cuando TMDB no los tiene', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuestaFetch({ id: 23, title: 'Corto' })));

    await expect(obtenerFicha(TIPO_TITULO.PELICULA, 23)).resolves.toMatchObject({
      generos: [],
      paises: [],
      duracionMinutos: null,
      clasificacion: null,
      equipo: [],
      reparto: [],
    });
  });

  it('convierte un 404 de la ficha en un recurso no encontrado', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));

    await expect(obtenerFicha(TIPO_TITULO.PELICULA, 24)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('lista las recomendaciones sin contenido adulto, recortadas y con caché', async () => {
    const resultados = Array.from({ length: TMDB_CONFIG.MAX_TITULOS_SIMILARES + 2 }, (_, i) => ({
      id: 100 + i,
      title: `Película ${i}`,
      release_date: '2020-01-01',
      poster_path: null,
      vote_average: 7,
      adult: i === 0,
    }));
    const fetchMock = vi.fn().mockResolvedValue(respuestaFetch({ results: resultados }));
    vi.stubGlobal('fetch', fetchMock);

    const recomendaciones = await listarRecomendaciones({ tipo: TIPO_TITULO.PELICULA, tmdbId: 25 });
    await listarRecomendaciones({ tipo: TIPO_TITULO.PELICULA, tmdbId: 25 });

    expect(recomendaciones).toHaveLength(TMDB_CONFIG.MAX_TITULOS_SIMILARES);
    expect(recomendaciones[0]).toEqual({
      tmdbId: 101,
      tipo: 'pelicula',
      nombre: 'Película 1',
      posterUrl: null,
      anio: 2020,
      puntuacion: 7,
    });
    expect(new URL(fetchMock.mock.calls[0][0]).pathname).toBe('/3/movie/25/recommendations');
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
