import { describe, expect, it } from 'vitest';
import {
  formatearCantidadIdiomas,
  nombreIdioma,
  obtenerIdiomaPreferido,
  ordenarIdiomas,
  unirIdiomasPorPlataforma,
} from './idiomas.js';

const NETFLIX = { id: 1, nombre: 'Netflix' };
const MAX = { id: 2, nombre: 'Max' };

describe('obtenerIdiomaPreferido', () => {
  it('toma el idioma de la primera etiqueta válida del navegador', () => {
    expect(obtenerIdiomaPreferido(['pt-BR', 'en'])).toBe('pt');
    expect(obtenerIdiomaPreferido(['no es un idioma', 'en-US'])).toBe('en');
  });

  it('usa el idioma de la aplicación si el navegador no informa ninguno válido', () => {
    expect(obtenerIdiomaPreferido([])).toBe('es');
    expect(obtenerIdiomaPreferido(['@@'])).toBe('es');
  });
});

describe('nombreIdioma', () => {
  it('traduce el código al idioma de la aplicación, con mayúscula inicial', () => {
    expect(nombreIdioma('en')).toBe('Inglés');
    expect(nombreIdioma('pt')).toBe('Portugués');
  });

  it('devuelve el código si no lo puede traducir', () => {
    expect(nombreIdioma('Español')).toBe('Español');
  });
});

describe('formatearCantidadIdiomas', () => {
  it('usa singular o plural según la cantidad', () => {
    expect(formatearCantidadIdiomas(1)).toBe('1 idioma');
    expect(formatearCantidadIdiomas(3)).toBe('3 idiomas');
  });
});

describe('ordenarIdiomas', () => {
  it('pone primero el preferido y el resto en orden alfabético', () => {
    expect(ordenarIdiomas(['pt', 'fr', 'en', 'es'], 'en')).toEqual([
      { codigo: 'en', nombre: 'Inglés', esPreferido: true },
      { codigo: 'es', nombre: 'Español', esPreferido: false },
      { codigo: 'fr', nombre: 'Francés', esPreferido: false },
      { codigo: 'pt', nombre: 'Portugués', esPreferido: false },
    ]);
  });

  it('ordena alfabéticamente si el preferido no está', () => {
    expect(ordenarIdiomas(['pt', 'es'], 'ja').map(({ codigo }) => codigo)).toEqual(['es', 'pt']);
  });
});

describe('unirIdiomasPorPlataforma', () => {
  it('une los idiomas de una plataforma presente en varias ofertas', () => {
    const ofertas = [
      {
        plataformas: [
          { plataforma: { ...NETFLIX, audios: ['es'], subtitulos: ['es'] }, esPropia: false },
        ],
      },
      {
        plataformas: [
          { plataforma: { ...NETFLIX, audios: ['en', 'es'], subtitulos: [] }, esPropia: false },
        ],
      },
    ];

    const [netflix] = unirIdiomasPorPlataforma(ofertas);

    expect(netflix.audios).toEqual(['es', 'en']);
    expect(netflix.subtitulos).toEqual(['es']);
  });

  it('incluye las plataformas sin idiomas, con listas vacías, y pone primero las propias', () => {
    const ofertas = [
      {
        plataformas: [
          { plataforma: { ...NETFLIX, audios: ['es'], subtitulos: [] }, esPropia: false },
          { plataforma: { ...MAX, audios: [], subtitulos: ['en'] }, esPropia: true },
          {
            plataforma: { id: 3, nombre: 'Disney Plus', audios: null, subtitulos: null },
            esPropia: true,
          },
          {
            plataforma: { id: 4, nombre: 'Paramount Plus', audios: [], subtitulos: [] },
            esPropia: true,
          },
        ],
      },
    ];

    const resultado = unirIdiomasPorPlataforma(ofertas);

    expect(resultado.map(({ plataforma }) => plataforma.nombre)).toEqual([
      'Max',
      'Disney Plus',
      'Paramount Plus',
      'Netflix',
    ]);
    expect(resultado[1]).toMatchObject({ consultado: false, audios: [], subtitulos: [] });
    expect(resultado[2]).toMatchObject({ consultado: true, audios: [], subtitulos: [] });
  });

  it('marca como consultada una plataforma si alguna de sus ofertas trajo los idiomas', () => {
    const ofertas = [
      { plataformas: [{ plataforma: { ...NETFLIX, audios: null, subtitulos: null } }] },
      { plataformas: [{ plataforma: { ...NETFLIX, audios: ['es'], subtitulos: [] } }] },
    ];

    const [netflix] = unirIdiomasPorPlataforma(ofertas);

    expect(netflix).toMatchObject({ consultado: true, audios: ['es'], subtitulos: [] });
  });
});
