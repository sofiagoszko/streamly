import { describe, it, expect } from 'vitest';
import {
  busquedaPropiasSchema,
  busquedaSchema,
  personaBusquedaSchema,
  personaIdBusquedaSchema,
  tieneCriterioBusqueda,
  tieneFiltrosAvanzados,
  tituloParamsSchema,
} from './busqueda.schema.js';

describe('tituloParamsSchema', () => {
  it('convierte el identificador de la ruta a número', () => {
    expect(tituloParamsSchema.parse({ tipo: 'serie', tmdbId: '1399' })).toEqual({
      tipo: 'serie',
      tmdbId: 1399,
    });
  });

  it.each(['0', '-1', '1e3', '1.5', '2147483648', 'abc'])(
    'rechaza el identificador %s',
    (tmdbId) => {
      expect(tituloParamsSchema.safeParse({ tipo: 'pelicula', tmdbId }).success).toBe(false);
    },
  );

  it('rechaza un tipo desconocido', () => {
    expect(tituloParamsSchema.safeParse({ tipo: 'juego', tmdbId: '1' }).success).toBe(false);
  });
});

describe('busquedaSchema', () => {
  it('acepta géneros unificados y el identificador positivo de una persona', () => {
    expect(
      busquedaSchema.parse({ q: 'Dune', genero: 'fantasia-ciencia-ficcion', persona: '6193' }),
    ).toMatchObject({ genero: 'fantasia-ciencia-ficcion', persona: 6193, pagina: 1 });
  });

  it('rechaza los filtros viejos de actor y director', () => {
    expect(busquedaSchema.safeParse({ q: 'Dune', actor: '6193' }).success).toBe(false);
    expect(busquedaSchema.safeParse({ q: 'Dune', director: '525' }).success).toBe(false);
  });

  it('permite omitir el título si se seleccionó otro filtro', () => {
    expect(busquedaSchema.parse({ genero: 'drama' })).toMatchObject({
      q: '',
      genero: 'drama',
      pagina: 1,
    });
    expect(busquedaSchema.safeParse({}).success).toBe(false);
  });

  it('rechaza identificadores TMDB como género y parámetros desconocidos', () => {
    expect(busquedaSchema.safeParse({ q: 'Dune', genero: '18' }).success).toBe(false);
    expect(busquedaSchema.safeParse({ q: 'Dune', personaNombre: 'Leonardo' }).success).toBe(false);
  });

  it('permite omitir el título en la búsqueda por plataformas propias', () => {
    expect(busquedaPropiasSchema.parse({})).toMatchObject({ q: '', pagina: 1 });
  });

  it.each(['', '0', '-1', '1.5', '1e2', '2147483648', 'invalido'])(
    'rechaza el identificador %j',
    (identificador) => {
      expect(busquedaSchema.safeParse({ q: 'Dune', persona: identificador }).success).toBe(false);
    },
  );

  it('valida búsquedas y referencias de personas sin rol', () => {
    expect(personaBusquedaSchema.parse({ q: '  Leo ' })).toEqual({ q: 'Leo' });
    expect(personaBusquedaSchema.safeParse({ q: 'L' }).success).toBe(false);
    expect(personaBusquedaSchema.safeParse({ q: 'Leo', rol: 'actor' }).success).toBe(false);
    expect(personaIdBusquedaSchema.parse({ id: '6193' }).id).toBe(6193);
  });

  it('identifica filtros avanzados desde la función compartida', () => {
    expect(tieneFiltrosAvanzados({ genero: 'drama' })).toBe(true);
    expect(tieneFiltrosAvanzados({ tipo: 'pelicula' })).toBe(false);
  });

  it('reconoce si hay un texto o un filtro para buscar', () => {
    expect(tieneCriterioBusqueda({ q: 'Dune' })).toBe(true);
    expect(tieneCriterioBusqueda({ q: '', anio: 2021 })).toBe(true);
    expect(tieneCriterioBusqueda({ q: '   ', pagina: 1 })).toBe(false);
    expect(tieneCriterioBusqueda()).toBe(false);
  });
});
