import { describe, expect, it } from 'vitest';
import { formatearDuracion, formatearTemporadas, nombrePais, unirNombres } from './formatoFicha.js';

describe('formatoFicha', () => {
  it.each([
    [155, 'pelicula', '2 h 35 min'],
    [120, 'pelicula', '2 h'],
    [52, 'serie', '52 min por episodio'],
    [null, 'pelicula', null],
    [0, 'serie', null],
  ])('formatea %s minutos de una %s como %s', (minutos, tipo, esperado) => {
    expect(formatearDuracion(minutos, tipo)).toBe(esperado);
  });

  it('arma temporadas y episodios en singular o plural y omite los que faltan', () => {
    expect(formatearTemporadas({ temporadas: 1, episodios: 24 })).toEqual([
      '1 temporada',
      '24 episodios',
    ]);
    expect(formatearTemporadas({ temporadas: null, episodios: 1 })).toEqual(['1 episodio']);
    expect(formatearTemporadas({ temporadas: null, episodios: null })).toEqual([]);
  });

  it('traduce el código de país y deja el código si no lo reconoce', () => {
    expect(nombrePais('AR')).toBe('Argentina');
    expect(nombrePais('AA')).toBe('AA');
  });

  it('une los nombres como una enumeración en español', () => {
    expect(unirNombres(['Ana', 'Juan', 'Lía'])).toBe('Ana, Juan y Lía');
    expect(unirNombres([])).toBeNull();
  });
});
