import { describe, expect, it } from 'vitest';
import { combinarEquipoYReparto, nombresConFuncion } from './reparto.js';

const EQUIPO = [
  { id: 1, nombre: 'Lucía Ferraro', funciones: ['creacion', 'direccion'] },
  { id: 2, nombre: 'Pablo Sur', funciones: ['guion'] },
];

describe('reparto', () => {
  it('pone primero al equipo con sus funciones y después al reparto con su personaje', () => {
    expect(
      combinarEquipoYReparto({
        equipo: EQUIPO,
        reparto: [
          { id: 1, nombre: 'Lucía Ferraro', personaje: 'Cameo' },
          { id: 3, nombre: 'Ana Ríos', personaje: null },
        ],
      }),
    ).toEqual([
      { clave: 'equipo-1', nombre: 'Lucía Ferraro', rol: 'Creación · Dirección' },
      { clave: 'equipo-2', nombre: 'Pablo Sur', rol: 'Guion' },
      { clave: 'reparto-1', nombre: 'Lucía Ferraro', rol: 'Cameo' },
      { clave: 'reparto-3', nombre: 'Ana Ríos', rol: 'Reparto' },
    ]);
  });

  it('devuelve una lista vacía si no hay equipo ni reparto', () => {
    expect(combinarEquipoYReparto()).toEqual([]);
  });

  it('elige los nombres de quienes cumplen una función', () => {
    expect(nombresConFuncion(EQUIPO, 'creacion')).toEqual(['Lucía Ferraro']);
    expect(nombresConFuncion(EQUIPO, 'direccion')).toEqual(['Lucía Ferraro']);
    expect(nombresConFuncion([], 'guion')).toEqual([]);
  });
});
