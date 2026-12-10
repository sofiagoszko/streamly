import { describe, it, expect } from 'vitest';
import { rutaRecursoTitulo } from './rutaRecursoTitulo.js';

describe('rutaRecursoTitulo', () => {
  it('arma la ruta del recurso con el tipo y el id del título', () => {
    expect(rutaRecursoTitulo('/titulos', 'pelicula', 42)).toBe('/titulos/pelicula/42');
  });

  it('codifica el tipo y el id para que no cambien la ruta', () => {
    expect(rutaRecursoTitulo('/watchlist', '../admin', '1?x=2')).toBe(
      '/watchlist/..%2Fadmin/1%3Fx%3D2',
    );
  });
});
