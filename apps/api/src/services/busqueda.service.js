import { GENEROS_BUSQUEDA, PAGINA_MAXIMA, TIPO_TITULO } from '@buscador/shared/constants';
import { tieneFiltrosAvanzados } from '@buscador/shared/schemas';
import { z } from 'zod';
import {
  DEPARTAMENTOS_PERSONA_BUSQUEDA,
  JOB_DIRECTOR_TMDB,
  TMDB_CONFIG,
} from '../config/tmdb.config.js';
import * as tmdbIntegration from '../integrations/tmdb.integration.js';
import {
  creditosPersonaSchema,
  respuestaBusquedaSchema,
  respuestaTmdbBusquedaSchema,
} from '../models/busqueda.model.js';
import { generoSchema } from '../models/genero.model.js';
import { personaSchema, respuestaCreditosCombinadosSchema } from '../models/persona.model.js';
import { NotFoundError } from '../errors/index.js';
import { parseYear } from '../utils/date.js';
import { validateExternalResponse } from '../utils/validateExternalResponse.js';

const TIPOS_BUSQUEDA = Object.freeze([TIPO_TITULO.PELICULA, TIPO_TITULO.SERIE]);

const respuestaPersonasSchema = z.object({
  resultados: z.array(personaSchema),
  totalPaginas: z.number().int().min(0),
});

const generosPorId = new Map(GENEROS_BUSQUEDA.map((genero) => [genero.id, genero]));

function esDirector(credito) {
  return (
    (credito.puesto ?? credito.job)?.toLocaleLowerCase('en') ===
    JOB_DIRECTOR_TMDB.toLocaleLowerCase('en')
  );
}

function creditosDePersona(creditos) {
  const porTitulo = new Map();
  for (const credito of [...creditos.cast, ...creditos.crew.filter(esDirector)]) {
    if (!porTitulo.has(credito.tmdbId)) {
      porTitulo.set(credito.tmdbId, credito);
    }
  }
  return [...porTitulo.values()];
}

function tieneCreditos(creditos) {
  return creditos.cast.length > 0 || creditos.crew.some(esDirector);
}

function tieneGenero(item, generoIds) {
  return generoIds === undefined || generoIds.some((id) => item.generoIds.includes(id));
}

function obtenerGeneroIds(filtros, tipo) {
  if (filtros.genero === undefined) {
    return undefined;
  }

  return generosPorId.get(filtros.genero).tmdbIds[tipo];
}

async function obtenerCreditosDePersona({ personaId, tipo }) {
  const respuesta = validateExternalResponse(
    creditosPersonaSchema,
    await tmdbIntegration.obtenerCreditosPersona({ personaId, tipo }),
  );

  return creditosDePersona(respuesta);
}

async function normalizarRespuestaFiltrada(respuestaExterna, tipo, filtros, generoIds) {
  const respuesta = validateExternalResponse(respuestaTmdbBusquedaSchema, respuestaExterna);
  const idsDePersona =
    filtros.persona === undefined
      ? null
      : new Set(
          (await obtenerCreditosDePersona({ personaId: filtros.persona, tipo })).map(
            ({ tmdbId }) => tmdbId,
          ),
        );

  const resultados = respuesta.resultados.filter(
    (item) =>
      tieneGenero(item, generoIds) && (idsDePersona === null || idsDePersona.has(item.tmdbId)),
  );

  return { ...respuesta, resultados };
}

function crearRespuestaVacia(tipo, pagina) {
  return {
    resultados: [],
    pagina,
    totalResultados: 0,
    totalPaginas: 0,
    tipo,
  };
}

async function buscarSinTextoConPersona(filtros, tipo, generoIds) {
  const creditos = await obtenerCreditosDePersona({ personaId: filtros.persona, tipo });
  const resultadosOrdenados = creditos
    .filter(
      (credito) =>
        (filtros.anio === undefined || parseYear(credito.fecha) === filtros.anio) &&
        tieneGenero(credito, generoIds),
    )
    .sort((a, b) => b.relevancia - a.relevancia);
  const totalPaginas = Math.min(
    PAGINA_MAXIMA,
    Math.ceil(resultadosOrdenados.length / TMDB_CONFIG.RESULTADOS_POR_PAGINA),
  );
  const inicio = (filtros.pagina - 1) * TMDB_CONFIG.RESULTADOS_POR_PAGINA;

  return {
    resultados: resultadosOrdenados.slice(inicio, inicio + TMDB_CONFIG.RESULTADOS_POR_PAGINA),
    pagina: filtros.pagina,
    totalResultados: resultadosOrdenados.length,
    totalPaginas,
  };
}

async function buscarTipoPagina(filtros, tipo, pagina) {
  const generoIds = obtenerGeneroIds(filtros, tipo);
  if (generoIds?.length === 0) {
    return crearRespuestaVacia(tipo, pagina);
  }

  if (!filtros.q.trim() && filtros.persona !== undefined) {
    return buscarSinTextoConPersona({ ...filtros, pagina }, tipo, generoIds);
  }

  const respuestaExterna = filtros.q.trim()
    ? await tmdbIntegration.buscarTitulosPorTexto({
        tipo,
        q: filtros.q,
        anio: filtros.anio,
        pagina,
      })
    : await tmdbIntegration.descubrirTitulos({
        tipo,
        anio: filtros.anio,
        generoIds,
        pagina,
      });

  return normalizarRespuestaFiltrada(respuestaExterna, tipo, filtros, generoIds);
}

async function buscarPagina(filtros) {
  const tipos = filtros.tipo ? [filtros.tipo] : TIPOS_BUSQUEDA;
  const respuestas = await Promise.all(
    tipos.map((tipo) => buscarTipoPagina(filtros, tipo, filtros.pagina)),
  );

  return combinarRespuestas(respuestas, filtros.pagina);
}

// Junta las respuestas de películas y series en una sola página ordenada por relevancia y
// quita los campos internos que no se envían al cliente.
export function combinarRespuestas(respuestas, pagina) {
  const resultados = respuestas
    .flatMap((respuesta) => respuesta.resultados)
    .sort((a, b) => b.relevancia - a.relevancia)
    .map(({ relevancia: _relevancia, generoIds: _generoIds, fecha: _fecha, ...resultado }) =>
      Object.fromEntries(Object.entries(resultado).filter(([clave]) => clave !== 'puesto')),
    );

  return validateExternalResponse(respuestaBusquedaSchema, {
    resultados,
    pagina,
    totalResultados: respuestas.reduce((total, respuesta) => total + respuesta.totalResultados, 0),
    totalPaginas: Math.max(...respuestas.map((respuesta) => respuesta.totalPaginas)),
  });
}

export async function buscarTitulos(filtros, { avanzarSiVacio = true } = {}) {
  const hayFiltrosAvanzados = tieneFiltrosAvanzados(filtros);
  const ultimaPagina =
    hayFiltrosAvanzados && avanzarSiVacio
      ? Math.min(PAGINA_MAXIMA, filtros.pagina + TMDB_CONFIG.MAX_PAGINAS_BUSQUEDA_FILTRADA - 1)
      : filtros.pagina;
  let respuesta;

  for (let pagina = filtros.pagina; pagina <= ultimaPagina; pagina += 1) {
    respuesta = await buscarPagina({ ...filtros, pagina });
    if (
      !hayFiltrosAvanzados ||
      respuesta.resultados.length > 0 ||
      pagina >= respuesta.totalPaginas
    ) {
      return respuesta;
    }
  }

  return respuesta;
}

export async function listarGeneros() {
  const [generosPelicula, generosSerie] = await Promise.all([
    tmdbIntegration.listarGenerosPorTipo(TIPO_TITULO.PELICULA),
    tmdbIntegration.listarGenerosPorTipo(TIPO_TITULO.SERIE),
  ]);
  const generosDisponibles = new Map([
    [TIPO_TITULO.PELICULA, validateExternalResponse(z.array(generoSchema), generosPelicula)],
    [TIPO_TITULO.SERIE, validateExternalResponse(z.array(generoSchema), generosSerie)],
  ]);

  return GENEROS_BUSQUEDA.filter((genero) =>
    Object.entries(genero.tmdbIds).some(([tipo, ids]) => {
      const idsDisponibles = new Set(generosDisponibles.get(tipo).map(({ id }) => id));
      return ids.some((id) => idsDisponibles.has(id));
    }),
  )
    .map(({ id, nombre }) => ({ id, nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

async function actuaODirige(personaId) {
  const creditos = validateExternalResponse(
    respuestaCreditosCombinadosSchema,
    await tmdbIntegration.obtenerCreditosCombinados({ personaId }),
  );
  return tieneCreditos(creditos);
}

function esDepartamentoBuscado(persona) {
  return DEPARTAMENTOS_PERSONA_BUSQUEDA.includes(
    persona.departamentoConocido?.toLocaleLowerCase('en'),
  );
}

export async function buscarPersonas({ q }) {
  const personas = [];
  const idsIncluidos = new Set();
  let personasSecundariasValidadas = 0;
  let totalPaginas = 1;

  for (
    let pagina = 1;
    pagina <= Math.min(totalPaginas, TMDB_CONFIG.MAX_PAGINAS_BUSQUEDA_PERSONAS) &&
    personas.length < TMDB_CONFIG.MAX_PERSONAS_SUGERIDAS;
    pagina += 1
  ) {
    const respuesta = validateExternalResponse(
      respuestaPersonasSchema,
      await tmdbIntegration.buscarPersonas({ q, pagina }),
    );
    totalPaginas = respuesta.totalPaginas;

    const candidatasPrincipales = respuesta.resultados.filter(esDepartamentoBuscado);
    const idsPrincipalesNuevos = new Set(
      candidatasPrincipales.map(({ id }) => id).filter((id) => !idsIncluidos.has(id)),
    );
    const candidatasSecundarias = respuesta.resultados.filter(
      (persona) => !candidatasPrincipales.includes(persona) && !idsIncluidos.has(persona.id),
    );
    const cuposRestantes = Math.max(
      0,
      TMDB_CONFIG.MAX_PERSONAS_SUGERIDAS - personas.length - idsPrincipalesNuevos.size,
    );
    const cantidadAValidar = Math.min(
      cuposRestantes === 0 ? 0 : candidatasSecundarias.length,
      TMDB_CONFIG.MAX_PERSONAS_SECUNDARIAS_A_VALIDAR - personasSecundariasValidadas,
    );
    const validadasSecundarias = new Set();

    for (
      let inicio = 0;
      inicio < cantidadAValidar;
      inicio += TMDB_CONFIG.TAMANIO_LOTE_CREDITOS_PERSONAS
    ) {
      const lote = candidatasSecundarias.slice(
        inicio,
        Math.min(inicio + TMDB_CONFIG.TAMANIO_LOTE_CREDITOS_PERSONAS, cantidadAValidar),
      );
      const elegibles = await Promise.all(
        lote.map(async ({ id }) => ((await actuaODirige(id)) ? id : null)),
      );
      elegibles.filter((id) => id !== null).forEach((id) => validadasSecundarias.add(id));
      personasSecundariasValidadas += lote.length;

      if (validadasSecundarias.size >= cuposRestantes) {
        break;
      }
    }

    for (const persona of respuesta.resultados) {
      const esElegible =
        candidatasPrincipales.includes(persona) || validadasSecundarias.has(persona.id);
      if (!esElegible || idsIncluidos.has(persona.id)) {
        continue;
      }

      idsIncluidos.add(persona.id);
      personas.push({ id: persona.id, nombre: persona.nombre, fotoUrl: persona.fotoUrl });

      if (personas.length >= TMDB_CONFIG.MAX_PERSONAS_SUGERIDAS) {
        break;
      }
    }
  }

  return personas;
}

export async function obtenerPersona({ id }) {
  const persona = validateExternalResponse(
    personaSchema,
    await tmdbIntegration.obtenerPersona({ personaId: id }),
  );

  if (!(await actuaODirige(id))) {
    throw new NotFoundError('No se encontró un actor o director con ese identificador');
  }

  return { id: persona.id, nombre: persona.nombre, fotoUrl: persona.fotoUrl };
}
