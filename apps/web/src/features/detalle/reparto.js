import { ETIQUETA_PERSONAJE_DESCONOCIDO, ETIQUETAS_FUNCION_EQUIPO } from './detalle.constants.js';

export function nombresConFuncion(equipo = [], funcion) {
  return equipo.filter(({ funciones }) => funciones.includes(funcion)).map(({ nombre }) => nombre);
}

export function combinarEquipoYReparto({ equipo = [], reparto = [] } = {}) {
  return [
    ...equipo.map(({ id, nombre, funciones }) => ({
      clave: `equipo-${id}`,
      nombre,
      rol: funciones.map((funcion) => ETIQUETAS_FUNCION_EQUIPO[funcion] ?? funcion).join(' · '),
    })),
    ...reparto.map(({ id, nombre, personaje }) => ({
      clave: `reparto-${id}`,
      nombre,
      rol: personaje ?? ETIQUETA_PERSONAJE_DESCONOCIDO,
    })),
  ];
}
