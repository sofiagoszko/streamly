import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LogosPlataformas } from './LogosPlataformas.jsx';

function plataforma(id, nombre) {
  return { id, tmdbProviderId: id, nombre, logoPath: `/${id}.jpg` };
}

const PLATAFORMAS = [
  plataforma(1, 'Netflix'),
  plataforma(2, 'Disney Plus'),
  plataforma(3, 'Max'),
  plataforma(4, 'Paramount Plus'),
];

describe('LogosPlataformas', () => {
  it('muestra hasta el máximo de logos y cuántas plataformas quedan afuera', () => {
    render(<LogosPlataformas plataformas={PLATAFORMAS} max={2} />);

    expect(screen.getAllByRole('img').map((logo) => logo.getAttribute('alt'))).toEqual([
      'Logo de Netflix',
      'Logo de Disney Plus',
    ]);
    expect(screen.getByText('+2')).toBeInTheDocument();
  });

  it('no muestra el contador si entran todas', () => {
    render(<LogosPlataformas plataformas={PLATAFORMAS.slice(0, 2)} max={3} />);

    expect(screen.getAllByRole('img')).toHaveLength(2);
    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument();
  });

  it('no muestra nada sin plataformas', () => {
    const { container } = render(<LogosPlataformas plataformas={[]} max={3} />);

    expect(container).toBeEmptyDOMElement();
  });
});
