import { z } from 'zod';
import { FUNCIONES_EQUIPO, REGION_PATTERN, TIPOS_TITULO } from '@buscador/shared/constants';
import { TMDB_CONFIG } from '../config/tmdb.config.js';
import { resultadoBusquedaSchema } from './busqueda.model.js';
import { tmdbImageUrlSchema } from './tmdb.model.js';

export const TITULO_COLUMNS =
  'id, tmdb_id, tipo, nombre, anio, sinopsis, poster_path, puntuacion, generos_tmdb, actualizado_en';
export const TITULO_PRIMARY_KEY = 'tmdb_id,tipo';

const TMDB_POSTER_BASE_URL = TMDB_CONFIG.POSTER_BASE_URL;
const NOMBRE_NO_DISPONIBLE = 'Título no disponible';

export function toRow(titulo) {
  const posterPath = titulo.posterUrl?.startsWith(TMDB_POSTER_BASE_URL)
    ? titulo.posterUrl.slice(TMDB_POSTER_BASE_URL.length)
    : null;

  return {
    tmdb_id: titulo.tmdbId,
    tipo: titulo.tipo,
    nombre: titulo.nombre ?? NOMBRE_NO_DISPONIBLE,
    anio: titulo.anio,
    sinopsis: titulo.sinopsis,
    poster_path: posterPath,
    puntuacion: titulo.puntuacion,
    generos_tmdb: titulo.generosTmdb ?? null,
    actualizado_en: new Date().toISOString(),
  };
}

export function fromRow(row) {
  return {
    id: row.id,
    tmdbId: row.tmdb_id,
    tipo: row.tipo,
    nombre: row.nombre,
    anio: row.anio,
    sinopsis: row.sinopsis,
    posterUrl: row.poster_path ? `${TMDB_POSTER_BASE_URL}${row.poster_path}` : null,
    puntuacion: row.puntuacion,
    generosTmdb: row.generos_tmdb ?? null,
    actualizadoEn: row.actualizado_en,
  };
}

export const tituloSchema = z.object({
  tmdbId: z.number().int().positive(),
  tipo: z.enum(TIPOS_TITULO),
  nombre: z.string().nullable(),
  sinopsis: z.string().nullable(),
  posterUrl: tmdbImageUrlSchema.nullable(),
  anio: z.number().int().nullable(),
  puntuacion: z.number().min(0).max(10).nullable(),
  generosTmdb: z.array(z.number().int().positive()).nullable().default(null),
});

const enteroPositivoOpcionalSchema = z.number().int().positive().nullable();
const personaIdSchema = z.number().int().positive();

export const fichaTituloSchema = tituloSchema.extend({
  generos: z.array(z.string().min(1)),
  paises: z.array(z.string().regex(REGION_PATTERN)),
  duracionMinutos: enteroPositivoOpcionalSchema,
  temporadas: enteroPositivoOpcionalSchema,
  episodios: enteroPositivoOpcionalSchema,
  clasificacion: z.string().min(1).max(TMDB_CONFIG.MAX_LARGO_CLASIFICACION).nullable(),
  equipo: z
    .array(
      z.object({
        id: personaIdSchema,
        nombre: z.string().min(1),
        funciones: z.array(z.enum(FUNCIONES_EQUIPO)).min(1),
      }),
    )
    .max(TMDB_CONFIG.MAX_EQUIPO),
  reparto: z
    .array(
      z.object({
        id: personaIdSchema,
        nombre: z.string().min(1),
        personaje: z.string().min(1).nullable(),
      }),
    )
    .max(TMDB_CONFIG.MAX_REPARTO),
});

export const recomendacionesSchema = z
  .array(resultadoBusquedaSchema.omit({ relevancia: true }))
  .max(TMDB_CONFIG.MAX_TITULOS_SIMILARES);

export const titulosSimilaresSchema = z.object({
  titulos: z.array(
    resultadoBusquedaSchema.omit({ relevancia: true }).extend({
      plataformas: z.array(
        z.object({
          id: z.number().int().positive(),
          tmdbProviderId: z.number().int().positive(),
          nombre: z.string().min(1),
          logoPath: z.string().min(1).nullable(),
        }),
      ),
    }),
  ),
  verificacionIncompleta: z.boolean(),
});

export const tendenciasSchema = z.array(
  z.object({ posterUrlChica: tmdbImageUrlSchema, posterUrlGrande: tmdbImageUrlSchema }),
);
