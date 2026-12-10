import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { IconButton } from './IconButton.jsx';
import { IconButtonLink } from './IconButtonLink.jsx';

describe('IconButton', () => {
  it('es de tipo button y avisa el clic', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<IconButton aria-label="Cerrar" onClick={onClick} />);

    const boton = screen.getByRole('button', { name: 'Cerrar' });
    expect(boton).toHaveAttribute('type', 'button');

    await user.click(boton);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('deshabilitado no avisa el clic', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<IconButton variant="outline" aria-label="Guardar" disabled onClick={onClick} />);

    const boton = screen.getByRole('button', { name: 'Guardar' });
    expect(boton).toBeDisabled();

    await user.click(boton);

    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('IconButtonLink', () => {
  it('enlaza a la ruta pedida con su nombre accesible', () => {
    render(
      <MemoryRouter>
        <IconButtonLink variant="outline" to="/iniciar-sesion" aria-label="Iniciar sesión" />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute(
      'href',
      '/iniciar-sesion',
    );
  });
});
