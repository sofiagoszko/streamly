import {
  FUENTE_PUNTUACION,
  FUNCION_EQUIPO,
  NOMBRES_REGION,
  TIPO_OFERTA,
  TIPO_TITULO,
} from '@buscador/shared/constants';
import { ESCALA_PUNTUACION } from '../../utils/formatearPuntuacion.js';

export const RUTA_API_TITULOS = '/titulos';

export const ETIQUETAS_FUNCION_EQUIPO = Object.freeze({
  [FUNCION_EQUIPO.CREACION]: 'Creación',
  [FUNCION_EQUIPO.DIRECCION]: 'Dirección',
  [FUNCION_EQUIPO.GUION]: 'Guion',
});

export const RESPONSABLES_POR_TIPO = Object.freeze({
  [TIPO_TITULO.PELICULA]: { funcion: FUNCION_EQUIPO.DIRECCION, etiqueta: 'Dirigida por' },
  [TIPO_TITULO.SERIE]: { funcion: FUNCION_EQUIPO.CREACION, etiqueta: 'Creada por' },
});

export const ETIQUETA_PERSONAJE_DESCONOCIDO = 'Reparto';

export const PRESENTACION_PUNTUACION = Object.freeze({
  [FUENTE_PUNTUACION.TMDB]: {
    etiqueta: 'TMDB',
    nombre: 'TMDB',
    decimales: 1,
    sufijo: ESCALA_PUNTUACION,
  },
  [FUENTE_PUNTUACION.IMDB]: {
    etiqueta: 'IMDb',
    nombre: 'IMDb',
    decimales: 1,
    sufijo: ESCALA_PUNTUACION,
  },
  [FUENTE_PUNTUACION.ROTTEN_TOMATOES]: {
    etiqueta: 'RT',
    nombre: 'Rotten Tomatoes',
    decimales: 0,
    sufijo: '%',
  },
});

export const PROVEEDOR_PUNTUACIONES_EXTERNAS = 'MDBList';

export const FUENTES_PUNTUACION_EXTERNAS = Object.freeze([
  FUENTE_PUNTUACION.IMDB,
  FUENTE_PUNTUACION.ROTTEN_TOMATOES,
]);

export const SIMILARES_VISIBLES = 6;

export const MENSAJE_VERIFICACION_INCOMPLETA =
  'No pudimos verificar las plataformas de algunos títulos.';

export const GRILLA_HERO_CLASS_NAME = 'grid gap-6 md:grid-cols-[minmax(12rem,16rem)_1fr] md:gap-10';

export const POSTER_HERO_CLASS_NAME =
  'mx-auto aspect-2/3 w-44 self-start rounded-card shadow-xl sm:w-56 md:w-full';

export const ETIQUETAS_OFERTA = Object.freeze({
  [TIPO_OFERTA.SUSCRIPCION]: 'Suscripción',
  [TIPO_OFERTA.GRATIS]: 'Gratis',
  [TIPO_OFERTA.CON_ANUNCIOS]: 'Gratis con anuncios',
  [TIPO_OFERTA.ALQUILER]: 'Alquiler',
  [TIPO_OFERTA.COMPRA]: 'Compra',
});

export const MAX_IDIOMAS_VISIBLES = 8;

export function formatearNombreRegion(codigo) {
  const nombre = NOMBRES_REGION[codigo];
  return nombre ? `${nombre} (${codigo})` : codigo;
}

export function marcarPlataformasPropias(ofertas, { distinguirPropias, seleccionadas }) {
  return ofertas.map(({ tipoOferta, plataformas }) => ({
    tipoOferta,
    plataformas: plataformas
      .map((plataforma) => ({
        plataforma,
        esPropia: !distinguirPropias || seleccionadas.has(plataforma.id),
      }))
      .sort((a, b) => Number(b.esPropia) - Number(a.esPropia)),
  }));
}
