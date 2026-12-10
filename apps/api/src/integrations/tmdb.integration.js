import { env } from '../config/env.config.js';
import {
  APPEND_FICHA_POR_TIPO,
  FUNCION_EQUIPO_POR_JOB_TMDB,
  PAISES_CLASIFICACION,
  RUTA_TMDB_POR_TIPO,
  TMDB_CONFIG,
} from '../config/tmdb.config.js';
import { ExternalServiceError, NotFoundError } from '../errors/index.js';
import { createConcurrencyLimiter } from '../utils/concurrencyLimiter.js';
import { parseYear } from '../utils/date.js';
import { fetchJson } from '../utils/fetchJson.js';
import { createTtlCache } from '../utils/ttlCache.js';
import {
  FUNCION_EQUIPO,
  REGION_PATTERN,
  TIPO_OFERTA,
  TIPO_TITULO,
} from '@buscador/shared/constants';
import { httpUrlSchema } from '@buscador/shared/schemas';

const { BASE_URL, TIMEOUT_MS, POSTER_BASE_URL, PROFILE_BASE_URL } = TMDB_CONFIG;
const TMDB_LANGUAGE = TMDB_CONFIG.LANGUAGE;

const PARAMETRO_ANIO_POR_TIPO = Object.freeze({
  [TIPO_TITULO.PELICULA]: 'primary_release_year',
  [TIPO_TITULO.SERIE]: 'first_air_date_year',
});

const CAMPO_FECHA_POR_TIPO = Object.freeze({
  [TIPO_TITULO.PELICULA]: 'release_date',
  [TIPO_TITULO.SERIE]: 'first_air_date',
});

const TIPO_OFERTA_POR_CLAVE_TMDB = Object.freeze({
  flatrate: TIPO_OFERTA.SUSCRIPCION,
  free: TIPO_OFERTA.GRATIS,
  ads: TIPO_OFERTA.CON_ANUNCIOS,
  rent: TIPO_OFERTA.ALQUILER,
  buy: TIPO_OFERTA.COMPRA,
});

const limitarConcurrencia = createConcurrencyLimiter(TMDB_CONFIG.MAX_CONCURRENT_REQUESTS);

const busquedasCache = createTtlCache({
  ttlMs: TMDB_CONFIG.CACHE_TTL_MS,
  maxEntries: TMDB_CONFIG.CACHE_MAX_ENTRIES,
});
const ofertasCache = createTtlCache({
  ttlMs: TMDB_CONFIG.CACHE_TTL_MS,
  maxEntries: TMDB_CONFIG.CACHE_MAX_ENTRIES,
});
const detallesCache = createTtlCache({
  ttlMs: TMDB_CONFIG.CACHE_TTL_MS,
  maxEntries: TMDB_CONFIG.CACHE_MAX_ENTRIES,
});
const creditosCache = createTtlCache({
  ttlMs: TMDB_CONFIG.CACHE_TTL_MS,
  maxEntries: TMDB_CONFIG.CACHE_MAX_ENTRIES,
});
const generosCache = createTtlCache({
  ttlMs: TMDB_CONFIG.CACHE_TTL_MS,
  maxEntries: TMDB_CONFIG.CACHE_MAX_ENTRIES_GENEROS,
});
const personasCache = createTtlCache({
  ttlMs: TMDB_CONFIG.CACHE_TTL_MS,
  maxEntries: TMDB_CONFIG.CACHE_MAX_ENTRIES_PERSONAS,
});
const creditosCombinadosCache = createTtlCache({
  ttlMs: TMDB_CONFIG.CACHE_TTL_MS,
  maxEntries: TMDB_CONFIG.CACHE_MAX_ENTRIES_ROLES_PERSONA,
});
const tendenciasCache = createTtlCache({
  ttlMs: TMDB_CONFIG.CACHE_TTL_MS,
  maxEntries: TMDB_CONFIG.CACHE_MAX_ENTRIES_TENDENCIAS,
});
const fichasCache = createTtlCache({
  ttlMs: TMDB_CONFIG.CACHE_TTL_MS,
  maxEntries: TMDB_CONFIG.CACHE_MAX_ENTRIES_FICHAS,
});
const recomendacionesCache = createTtlCache({
  ttlMs: TMDB_CONFIG.CACHE_TTL_MS,
  maxEntries: TMDB_CONFIG.CACHE_MAX_ENTRIES_RECOMENDACIONES,
});

function esNoEncontrado(error) {
  return error instanceof ExternalServiceError && error.cause?.status === 404;
}

function tmdbRequest(path, params) {
  return limitarConcurrencia(() => tmdbFetch(path, params));
}

async function tmdbFetch(path, params = {}) {
  if (!env.TMDB_API_KEY) {
    throw new ExternalServiceError('TMDB', new Error('Falta configurar TMDB_API_KEY'));
  }

  const url = new URL(BASE_URL + path);
  url.searchParams.set('api_key', env.TMDB_API_KEY);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }

  return fetchJson(url, { service: 'TMDB', timeoutMs: TIMEOUT_MS });
}

function mapearColeccion(items, mapear) {
  return Array.isArray(items) ? items.map(mapear) : items;
}

function obtenerTexto(valor) {
  return typeof valor === 'string' && valor.trim() ? valor : null;
}

function normalizarBase(item, tipo) {
  const fecha = item?.[CAMPO_FECHA_POR_TIPO[tipo]];

  return {
    tmdbId: item?.id,
    tipo,
    nombre: obtenerTexto(item?.title) ?? obtenerTexto(item?.name),
    posterUrl: item?.poster_path ? `${POSTER_BASE_URL}${item.poster_path}` : null,
    anio: parseYear(fecha),
    puntuacion: Number.isFinite(item?.vote_average) ? Number(item.vote_average) : null,
  };
}

function normalizarResultado(item, tipo) {
  return {
    ...normalizarBase(item, tipo),
    relevancia: Number.isFinite(item?.popularity) ? item.popularity : 0,
    generoIds: item?.genre_ids,
    fecha: item?.[CAMPO_FECHA_POR_TIPO[tipo]] ?? null,
  };
}

function normalizarRespuestaBusqueda(response, tipo) {
  return {
    resultados: mapearColeccion(response?.results, (item) => normalizarResultado(item, tipo)),
    pagina: response?.page,
    totalResultados: response?.total_results,
    totalPaginas: response?.total_pages,
  };
}

function normalizarPersona(persona) {
  return {
    id: persona?.id,
    nombre: persona?.name,
    fotoUrl: persona?.profile_path ? `${PROFILE_BASE_URL}${persona.profile_path}` : null,
    departamentoConocido: persona?.known_for_department ?? null,
  };
}

function normalizarCredito(credito, tipo) {
  return {
    ...normalizarResultado(credito, tipo),
    puesto: credito?.job,
  };
}

function parametrosBusqueda({ q, pagina }) {
  return {
    query: q,
    language: TMDB_LANGUAGE,
    include_adult: false,
    page: pagina,
  };
}

export function buscarTitulosPorTexto({ tipo, q, anio, pagina }) {
  const ruta = RUTA_TMDB_POR_TIPO[tipo];
  const parametros = parametrosBusqueda({ q, pagina });
  if (anio !== undefined) {
    parametros[PARAMETRO_ANIO_POR_TIPO[tipo]] = anio;
  }

  return busquedasCache.getOrSet(`texto:${tipo}:${q}:${anio ?? ''}:${pagina}`, async () => {
    const respuesta = await tmdbRequest(`/search/${ruta}`, parametros);
    return normalizarRespuestaBusqueda(respuesta, tipo);
  });
}

export function descubrirTitulos({
  tipo,
  anio,
  generoIds,
  generosExcluidos,
  puntuacionMinima,
  votosMinimos,
  pagina,
}) {
  const ruta = RUTA_TMDB_POR_TIPO[tipo];
  const parametros = {
    language: TMDB_LANGUAGE,
    include_adult: false,
    page: pagina,
    ...(anio === undefined ? {} : { [PARAMETRO_ANIO_POR_TIPO[tipo]]: anio }),
    // En TMDB, `|` combina los géneros como «alguno de» y `,` como «todos».
    ...(generoIds === undefined ? {} : { with_genres: generoIds.join('|') }),
    ...(generosExcluidos?.length ? { without_genres: generosExcluidos.join(',') } : {}),
    'vote_average.gte': puntuacionMinima,
    'vote_count.gte': votosMinimos,
  };
  const clave = [
    tipo,
    anio ?? '',
    generoIds?.join('|') ?? '',
    generosExcluidos?.join(',') ?? '',
    puntuacionMinima ?? '',
    votosMinimos ?? '',
    pagina,
  ].join(':');

  return busquedasCache.getOrSet(`discover:${clave}`, async () =>
    normalizarRespuestaBusqueda(await tmdbRequest(`/discover/${ruta}`, parametros), tipo),
  );
}

export function listarTendencias({ tipo }) {
  const ruta = RUTA_TMDB_POR_TIPO[tipo];
  return tendenciasCache.getOrSet(tipo, async () => {
    const respuesta = await tmdbRequest(`/trending/${ruta}/week`, { language: TMDB_LANGUAGE });
    const resultados = respuesta?.results;
    if (!Array.isArray(resultados)) {
      return resultados;
    }

    return resultados
      .map((item) => item?.poster_path)
      .filter((posterPath) => TMDB_CONFIG.POSTER_PATH_PATTERN.test(posterPath))
      .map((posterPath) => ({
        posterUrlChica: `${TMDB_CONFIG.POSTER_DESTACADO_BASE_URLS.CHICA}${posterPath}`,
        posterUrlGrande: `${TMDB_CONFIG.POSTER_DESTACADO_BASE_URLS.GRANDE}${posterPath}`,
      }));
  });
}

export function obtenerCreditosPersona({ personaId, tipo }) {
  return creditosCache.getOrSet(`${personaId}:${tipo}`, async () => {
    const ruta = RUTA_TMDB_POR_TIPO[tipo];
    const respuesta = await tmdbRequest(`/person/${personaId}/${ruta}_credits`, {
      language: TMDB_LANGUAGE,
    });
    return {
      cast: mapearColeccion(respuesta?.cast, (credito) => normalizarCredito(credito, tipo)),
      crew: mapearColeccion(respuesta?.crew, (credito) => normalizarCredito(credito, tipo)),
    };
  });
}

export function obtenerCreditosCombinados({ personaId }) {
  return creditosCombinadosCache.getOrSet(String(personaId), async () => {
    const respuesta = await tmdbRequest(`/person/${personaId}/combined_credits`, {
      language: TMDB_LANGUAGE,
    });
    return {
      cast: mapearColeccion(respuesta?.cast, (credito) => ({ id: credito?.id })),
      crew: mapearColeccion(respuesta?.crew, (credito) => ({
        id: credito?.id,
        job: credito?.job,
      })),
    };
  });
}

export function buscarPersonas({ q, pagina }) {
  const consulta = q.trim();
  return personasCache.getOrSet(
    `buscar:${consulta.toLocaleLowerCase('es')}:${pagina}`,
    async () => {
      const respuesta = await tmdbRequest('/search/person', {
        query: consulta,
        language: TMDB_LANGUAGE,
        include_adult: false,
        page: pagina,
      });
      return {
        resultados: mapearColeccion(respuesta?.results, normalizarPersona),
        totalPaginas: respuesta?.total_pages,
      };
    },
  );
}

export function obtenerPersona({ personaId }) {
  return personasCache.getOrSet(`id:${personaId}`, async () => {
    try {
      const respuesta = await tmdbRequest(`/person/${personaId}`, { language: TMDB_LANGUAGE });
      return normalizarPersona(respuesta);
    } catch (error) {
      if (esNoEncontrado(error)) {
        throw new NotFoundError('No se encontró la persona solicitada');
      }
      throw error;
    }
  });
}

export function listarGenerosPorTipo(tipo) {
  const ruta = RUTA_TMDB_POR_TIPO[tipo];
  return generosCache.getOrSet(tipo, async () => {
    const respuesta = await tmdbRequest(`/genre/${ruta}/list`, { language: TMDB_LANGUAGE });
    return mapearColeccion(respuesta?.genres, (genero) => ({
      id: genero?.id,
      nombre: genero?.name,
    }));
  });
}

function rutaDeTipo(tipo) {
  const ruta = RUTA_TMDB_POR_TIPO[tipo];
  if (!ruta) {
    throw new TypeError(`Tipo de título inválido: ${tipo}`);
  }
  return ruta;
}

async function consultarTitulo(tipo, tmdbId, path = '', parametros = {}) {
  try {
    return await tmdbRequest(`/${rutaDeTipo(tipo)}/${tmdbId}${path}`, {
      language: TMDB_LANGUAGE,
      ...parametros,
    });
  } catch (error) {
    if (esNoEncontrado(error)) {
      throw new NotFoundError('No se encontró el título solicitado');
    }
    throw error;
  }
}

function listaDe(valor) {
  return Array.isArray(valor) ? valor : [];
}

function enteroPositivo(valor) {
  return Number.isInteger(valor) && valor > 0 ? valor : null;
}

function normalizarDetalle(response, tipo) {
  return {
    ...normalizarBase(response, tipo),
    sinopsis: obtenerTexto(response?.overview),
    generosTmdb: listaDe(response?.genres)
      .map((genero) => genero?.id)
      .filter(Number.isInteger),
  };
}

export async function obtenerDetalle(tipo, tmdbId) {
  rutaDeTipo(tipo);
  return detallesCache.getOrSet(`${tipo}:${tmdbId}`, async () =>
    normalizarDetalle(await consultarTitulo(tipo, tmdbId), tipo),
  );
}

function certificacionesDePelicula(response) {
  return listaDe(response?.release_dates?.results).map((resultado) => ({
    pais: resultado?.iso_3166_1,
    certificacion:
      listaDe(resultado?.release_dates)
        .map((estreno) => obtenerTexto(estreno?.certification))
        .find(Boolean) ?? null,
  }));
}

function certificacionesDeSerie(response) {
  return listaDe(response?.content_ratings?.results).map((resultado) => ({
    pais: resultado?.iso_3166_1,
    certificacion: obtenerTexto(resultado?.rating),
  }));
}

function elegirClasificacion(certificaciones) {
  for (const pais of PAISES_CLASIFICACION) {
    const encontrada = certificaciones.find(
      (certificacion) => certificacion.pais === pais && certificacion.certificacion,
    );
    if (encontrada) {
      return encontrada.certificacion.trim().slice(0, TMDB_CONFIG.MAX_LARGO_CLASIFICACION);
    }
  }
  return null;
}

function funcionDeJob(job) {
  return Object.hasOwn(FUNCION_EQUIPO_POR_JOB_TMDB, job) ? FUNCION_EQUIPO_POR_JOB_TMDB[job] : null;
}

function combinarEquipo(miembros) {
  const porId = new Map();
  for (const { id, nombre, funcion } of miembros) {
    if (!enteroPositivo(id) || !nombre || !funcion) {
      continue;
    }
    const persona = porId.get(id) ?? { id, nombre, funciones: [] };
    if (!persona.funciones.includes(funcion)) {
      persona.funciones.push(funcion);
    }
    porId.set(id, persona);
  }
  return [...porId.values()].slice(0, TMDB_CONFIG.MAX_EQUIPO);
}

function miembroDeEquipo(persona, funcion) {
  return { id: persona?.id, nombre: obtenerTexto(persona?.name), funcion };
}

function personaDeReparto(id, nombre, personaje) {
  return { id, nombre: obtenerTexto(nombre), personaje: obtenerTexto(personaje) };
}

function recortarReparto(reparto) {
  return reparto
    .filter(({ id, nombre }) => enteroPositivo(id) && nombre)
    .slice(0, TMDB_CONFIG.MAX_REPARTO);
}

const DATOS_FICHA_POR_TIPO = Object.freeze({
  [TIPO_TITULO.PELICULA]: (response) => ({
    paises: listaDe(response?.production_countries).map((pais) => pais?.iso_3166_1),
    duracionMinutos: enteroPositivo(response?.runtime),
    temporadas: null,
    episodios: null,
    certificaciones: certificacionesDePelicula(response),
    equipo: listaDe(response?.credits?.crew).map((persona) =>
      miembroDeEquipo(persona, funcionDeJob(persona?.job)),
    ),
    reparto: listaDe(response?.credits?.cast).map((persona) =>
      personaDeReparto(persona?.id, persona?.name, persona?.character),
    ),
  }),
  [TIPO_TITULO.SERIE]: (response) => ({
    paises: listaDe(response?.origin_country),
    duracionMinutos:
      enteroPositivo(listaDe(response?.episode_run_time)[0]) ??
      enteroPositivo(response?.last_episode_to_air?.runtime),
    temporadas: enteroPositivo(response?.number_of_seasons),
    episodios: enteroPositivo(response?.number_of_episodes),
    certificaciones: certificacionesDeSerie(response),
    equipo: [
      ...listaDe(response?.created_by).map((persona) =>
        miembroDeEquipo(persona, FUNCION_EQUIPO.CREACION),
      ),
      ...listaDe(response?.aggregate_credits?.crew).flatMap((persona) =>
        listaDe(persona?.jobs).map((trabajo) =>
          miembroDeEquipo(persona, funcionDeJob(trabajo?.job)),
        ),
      ),
    ],
    reparto: listaDe(response?.aggregate_credits?.cast).map((persona) =>
      personaDeReparto(persona?.id, persona?.name, listaDe(persona?.roles)[0]?.character),
    ),
  }),
});

function normalizarFicha(response, tipo) {
  const { paises, certificaciones, equipo, reparto, ...datos } =
    DATOS_FICHA_POR_TIPO[tipo](response);

  return {
    ...normalizarDetalle(response, tipo),
    ...datos,
    generos: listaDe(response?.genres)
      .map((genero) => obtenerTexto(genero?.name))
      .filter(Boolean),
    paises: [...new Set(paises.filter((pais) => REGION_PATTERN.test(pais ?? '')))],
    clasificacion: elegirClasificacion(certificaciones),
    equipo: combinarEquipo(equipo),
    reparto: recortarReparto(reparto),
  };
}

export async function obtenerFicha(tipo, tmdbId) {
  rutaDeTipo(tipo);
  return fichasCache.getOrSet(`${tipo}:${tmdbId}`, async () => {
    const response = await consultarTitulo(tipo, tmdbId, '', {
      append_to_response: APPEND_FICHA_POR_TIPO[tipo],
    });
    detallesCache.set(`${tipo}:${tmdbId}`, normalizarDetalle(response, tipo));
    return normalizarFicha(response, tipo);
  });
}

export async function listarRecomendaciones({ tipo, tmdbId }) {
  rutaDeTipo(tipo);
  return recomendacionesCache.getOrSet(`${tipo}:${tmdbId}`, async () => {
    const response = await consultarTitulo(tipo, tmdbId, '/recommendations');
    const resultados = response?.results;
    if (!Array.isArray(resultados)) {
      return resultados;
    }
    return resultados
      .filter((item) => item?.adult !== true)
      .slice(0, TMDB_CONFIG.MAX_TITULOS_SIMILARES)
      .map((item) => normalizarBase(item, tipo));
  });
}

function normalizarOfertasDeRegion(datosRegion) {
  return Object.entries(TIPO_OFERTA_POR_CLAVE_TMDB).flatMap(([clave, tipoOferta]) => {
    const proveedores = Array.isArray(datosRegion?.[clave]) ? datosRegion[clave] : [];
    return proveedores
      .filter((proveedor) => Number.isInteger(proveedor?.provider_id))
      .map((proveedor) => ({
        tmdbProviderId: proveedor.provider_id,
        tipoOferta,
        logoPath: proveedor.logo_path ?? null,
      }));
  });
}

function normalizarOfertas(response) {
  const regiones = response?.results;
  if (!regiones || typeof regiones !== 'object' || Array.isArray(regiones)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(regiones).map(([region, datosRegion]) => [
      region,
      {
        enlaceTmdb: httpUrlSchema.safeParse(datosRegion?.link).data ?? null,
        ofertas: normalizarOfertasDeRegion(datosRegion),
      },
    ]),
  );
}

async function consultarOfertas(tipo, tmdbId) {
  try {
    const response = await tmdbRequest(`/${RUTA_TMDB_POR_TIPO[tipo]}/${tmdbId}/watch/providers`);
    return normalizarOfertas(response);
  } catch (error) {
    if (esNoEncontrado(error)) {
      return {};
    }
    throw error;
  }
}

export function obtenerOfertas({ tipo, tmdbId }) {
  return ofertasCache.getOrSet(`${tipo}:${tmdbId}`, () => consultarOfertas(tipo, tmdbId));
}
