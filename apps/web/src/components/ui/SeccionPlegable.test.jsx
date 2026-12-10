import { useEffect } from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { SeccionPlegable } from './SeccionPlegable.jsx';

describe('SeccionPlegable', () => {
  it('mantiene el acordeón plegable en todos los tamaños cuando plegableEnEscritorio es true', () => {
    render(
      <SeccionPlegable
        titulo="Comparar disponibilidad en otras regiones"
        resumen="Hasta 5 regiones"
        nivelTitulo="h3"
        plegableEnEscritorio
      >
        <p>Contenido interno</p>
      </SeccionPlegable>,
    );

    const encabezados = screen.getAllByRole('heading', {
      level: 3,
      name: /Comparar disponibilidad en otras regiones/,
    });
    expect(encabezados).toHaveLength(1);

    const boton = screen.getByRole('button', {
      name: /Comparar disponibilidad en otras regiones/i,
    });
    expect(boton).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'false');
  });

  it('con la variante divisor muestra el título y el resumen y sigue siendo plegable', () => {
    render(
      <SeccionPlegable
        titulo="Reparto y equipo"
        resumen="Dirección y reparto principal"
        variante="divisor"
        plegableEnEscritorio
      >
        <p>Contenido</p>
      </SeccionPlegable>,
    );

    const boton = screen.getByRole('button', { name: /Reparto y equipo/ });
    expect(boton).toHaveTextContent('Dirección y reparto principal');

    fireEvent.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Contenido')).toBeVisible();
  });

  it('con carga diferida monta el contenido recién al abrir la sección', () => {
    render(
      <SeccionPlegable
        titulo="Títulos similares"
        resumen="Resumen"
        plegableEnEscritorio
        cargaDiferida
      >
        <p>Contenido diferido</p>
      </SeccionPlegable>,
    );

    expect(screen.queryByText('Contenido diferido')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Títulos similares/ }));

    expect(screen.getByText('Contenido diferido')).toBeInTheDocument();
  });

  it('con carga diferida no vuelve a montar el contenido al cerrar y reabrir la sección', () => {
    let montajes = 0;
    function Contenido() {
      useEffect(() => {
        montajes += 1;
      }, []);
      return <p>Contenido diferido</p>;
    }

    render(
      <SeccionPlegable
        titulo="Títulos similares"
        resumen="Resumen"
        plegableEnEscritorio
        cargaDiferida
      >
        <Contenido />
      </SeccionPlegable>,
    );
    const boton = screen.getByRole('button', { name: /Títulos similares/ });

    fireEvent.click(boton);
    fireEvent.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(boton);

    expect(boton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Contenido diferido')).toBeInTheDocument();
    expect(montajes).toBe(1);
  });
});
