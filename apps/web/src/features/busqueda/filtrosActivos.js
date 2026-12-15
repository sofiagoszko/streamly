import { ETIQUETAS_FILTRO, ETIQUETAS_TIPO_TITULO } from './busqueda.constants.js';

export function listarFiltrosActivos(filtros, generos = []) {
  const activos = [];

  if (filtros.tipo) {
    activos.push({
      clave: 'tipo',
      categoria: ETIQUETAS_FILTRO.tipo,
      etiqueta: ETIQUETAS_TIPO_TITULO[filtros.tipo] ?? filtros.tipo,
    });
  }
  if (filtros.anio) {
    activos.push({
      clave: 'anio',
      categoria: ETIQUETAS_FILTRO.anio,
      etiqueta: String(filtros.anio),
    });
  }
  if (filtros.genero) {
    const genero = generos.find(({ id }) => String(id) === String(filtros.genero));
    activos.push({
      clave: 'genero',
      categoria: ETIQUETAS_FILTRO.genero,
      etiqueta: genero?.nombre ?? `${ETIQUETAS_FILTRO.genero} ${filtros.genero}`,
    });
  }
  if (filtros.persona) {
    activos.push({
      clave: 'persona',
      categoria: ETIQUETAS_FILTRO.persona,
      etiqueta: filtros.personaNombre || `Persona ${filtros.persona}`,
      esPersona: true,
    });
  }

  return activos;
}
