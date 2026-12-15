import { TIPO_TITULO } from '@buscador/shared/constants';

export const ETIQUETAS_TIPO_TITULO = Object.freeze({
  [TIPO_TITULO.PELICULA]: 'Películas',
  [TIPO_TITULO.SERIE]: 'Series',
});

export const RUTAS_API_BUSQUEDA = Object.freeze({
  TODAS: '/busqueda',
  PROPIAS: '/busqueda/propias',
  GENEROS: '/busqueda/generos',
  PERSONAS: '/busqueda/personas',
});

export const DEBOUNCE_BUSQUEDA_PERSONAS_MS = 250;

export const ETIQUETA_FILTRO_PERSONA = 'Actor / director';

export const ETIQUETAS_FILTRO = Object.freeze({
  tipo: 'Tipo',
  anio: 'Año',
  genero: 'Género',
  persona: ETIQUETA_FILTRO_PERSONA,
});

export const PLACEHOLDER_FILTRO_PERSONA = 'Buscar actor o director…';

export const CARDS_CARGANDO = 10;

export const MAX_PAGINAS_RESTAURABLES = 5;

export const MENSAJES_ERROR_FILTRO = Object.freeze({
  UNAUTHENTICATED: 'Tu sesión venció. Iniciá sesión de nuevo.',
  POR_DEFECTO: 'Ocurrió un error al filtrar por tus plataformas. Probá de nuevo más tarde.',
});
