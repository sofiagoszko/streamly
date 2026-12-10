import { ETIQUETA_FILTRO_PERSONA, ETIQUETAS_TIPO_TITULO } from './busqueda.constants.js';

export function listarFiltrosActivos(filtros, generos = []) {
  const activos = [];

  if (filtros.tipo) {
    activos.push({ clave: 'tipo', etiqueta: ETIQUETAS_TIPO_TITULO[filtros.tipo] ?? filtros.tipo });
  }
  if (filtros.anio) {
    activos.push({ clave: 'anio', etiqueta: String(filtros.anio) });
  }
  if (filtros.genero) {
    const genero = generos.find(({ id }) => String(id) === String(filtros.genero));
    activos.push({ clave: 'genero', etiqueta: `Género: ${genero?.nombre ?? filtros.genero}` });
  }
  if (filtros.persona) {
    activos.push({
      clave: 'persona',
      etiqueta: `${ETIQUETA_FILTRO_PERSONA}: ${filtros.personaNombre || `Persona ${filtros.persona}`}`,
      esPersona: true,
    });
  }

  return activos;
}
