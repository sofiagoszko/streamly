import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { ChipRadioGroup } from './ChipRadioGroup.jsx';

const OPCIONES = [
  { value: 1, label: 'Netflix', leading: <img alt="Logo de Netflix" src="/netflix.jpg" /> },
  { value: 2, label: 'Max' },
  { value: 3, label: 'Disney Plus' },
];

function Grupo({ onChange = () => {} }) {
  const [value, setValue] = useState(1);
  return (
    <ChipRadioGroup
      legend="Plataforma"
      name="plataforma"
      value={value}
      options={OPCIONES}
      onChange={(nuevo) => {
        setValue(nuevo);
        onChange(nuevo);
      }}
    />
  );
}

describe('ChipRadioGroup', () => {
  it('agrupa las opciones bajo la leyenda y nombra cada una solo con su texto', () => {
    render(<Grupo />);

    const grupo = screen.getByRole('group', { name: 'Plataforma' });
    expect(grupo).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Netflix' })).toBeChecked();
    expect(screen.queryByRole('img', { name: 'Logo de Netflix' })).not.toBeInTheDocument();
  });

  it('elige una opción con un click', async () => {
    const onChange = vi.fn();
    render(<Grupo onChange={onChange} />);

    await userEvent.click(screen.getByText('Max'));

    expect(screen.getByRole('radio', { name: 'Max' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Netflix' })).not.toBeChecked();
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('cambia de opción con las flechas del teclado', async () => {
    const onChange = vi.fn();
    render(<Grupo onChange={onChange} />);

    await userEvent.tab();
    expect(screen.getByRole('radio', { name: 'Netflix' })).toHaveFocus();

    await userEvent.keyboard('{ArrowRight}');

    expect(screen.getByRole('radio', { name: 'Max' })).toBeChecked();
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('puede ocultar la leyenda sin quitarle el nombre al grupo', () => {
    render(
      <ChipRadioGroup
        legend="Plataforma"
        legendHidden
        name="plataforma"
        value={2}
        options={OPCIONES}
        onChange={() => {}}
      />,
    );

    expect(screen.getByRole('group', { name: 'Plataforma' })).toBeInTheDocument();
    expect(screen.getByText('Plataforma')).toHaveClass('sr-only');
  });
});
