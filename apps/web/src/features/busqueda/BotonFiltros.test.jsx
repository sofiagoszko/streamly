import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BotonFiltros } from './BotonFiltros.jsx';

describe('BotonFiltros', () => {
  it('sin filtros se llama «Filtros» e indica que el panel está cerrado', () => {
    render(
      <BotonFiltros cantidadFiltros={0} abierto={false} panelId="panel" onAlternar={vi.fn()} />,
    );

    const boton = screen.getByRole('button', { name: 'Filtros' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(boton).toHaveAttribute('aria-controls', 'panel');
  });

  it('con filtros anuncia la cantidad y avisa al alternar', async () => {
    const onAlternar = vi.fn();
    const user = userEvent.setup();
    render(<BotonFiltros cantidadFiltros={2} abierto panelId="panel" onAlternar={onAlternar} />);

    const boton = screen.getByRole('button', { name: 'Filtros, 2 activos' });
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByText('2')).toHaveLength(1);

    await user.click(boton);

    expect(onAlternar).toHaveBeenCalledTimes(1);
  });
});
