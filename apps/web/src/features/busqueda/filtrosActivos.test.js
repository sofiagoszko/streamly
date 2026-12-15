import { describe, it, expect } from 'vitest';
import { FILTROS_INICIALES } from './busquedaReducer.js';
import { listarFiltrosActivos } from './filtrosActivos.js';

describe('listarFiltrosActivos', () => {
  it('arma una etiqueta por cada filtro elegido, con el nombre del género y de la persona', () => {
    const filtros = {
      ...FILTROS_INICIALES,
      q: 'Dune',
      tipo: 'serie',
      anio: '2021',
      genero: '18',
      persona: '6193',
      personaNombre: 'Leonardo DiCaprio',
    };

    expect(listarFiltrosActivos(filtros, [{ id: 18, nombre: 'Drama' }])).toEqual([
      { clave: 'tipo', categoria: 'Tipo', etiqueta: 'Series' },
      { clave: 'anio', categoria: 'Año', etiqueta: '2021' },
      { clave: 'genero', categoria: 'Género', etiqueta: 'Drama' },
      {
        clave: 'persona',
        categoria: 'Actor / director',
        etiqueta: 'Leonardo DiCaprio',
        esPersona: true,
      },
    ]);
  });

  it('usa el id de la persona si todavía no se cargó su nombre', () => {
    const filtros = { ...FILTROS_INICIALES, persona: '525' };

    expect(listarFiltrosActivos(filtros)).toEqual([
      { clave: 'persona', categoria: 'Actor / director', etiqueta: 'Persona 525', esPersona: true },
    ]);
  });

  it('no cuenta el título ni el filtro de plataformas propias', () => {
    const filtros = { ...FILTROS_INICIALES, q: 'Dune', soloPropias: true };

    expect(listarFiltrosActivos(filtros)).toEqual([]);
  });

  it('usa el id del género si todavía no se cargaron los nombres', () => {
    const filtros = { ...FILTROS_INICIALES, genero: '18' };

    expect(listarFiltrosActivos(filtros)).toEqual([
      { clave: 'genero', categoria: 'Género', etiqueta: 'Género 18' },
    ]);
  });
});
