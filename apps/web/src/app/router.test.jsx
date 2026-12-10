import { describe, it, expect, afterEach, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { act, screen, waitFor } from '@testing-library/react';
import { renderRoute } from '../test/renderRoute.jsx';
import { RUTAS } from './rutas.js';

const resultadoDune = {
  tmdbId: 1,
  tipo: 'pelicula',
  nombre: 'Dune',
  anio: 2021,
  posterUrl: null,
  puntuacion: 8.1,
};

const detalleDune = {
  ...resultadoDune,
  sinopsis: 'En un futuro lejano...',
};

function configurarFetch({ user = null } = {}) {
  const fetchMock = vi.fn((input) => {
    const url = new URL(input.toString(), window.location.origin);

    if (url.pathname === '/api/auth/session') {
      return Promise.resolve({ ok: true, json: async () => ({ data: { user } }) });
    }

    if (url.pathname === '/api/titulos/destacados') {
      return Promise.resolve({ ok: true, json: async () => ({ data: [] }) });
    }

    if (url.pathname === '/api/plataformas/propias') {
      return Promise.resolve({ ok: true, json: async () => ({ data: [] }) });
    }

    if (url.pathname === '/api/region') {
      return Promise.resolve({ ok: true, json: async () => ({ data: { region: 'AR' } }) });
    }

    if (url.pathname === '/api/busqueda') {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          data: {
            resultados: [resultadoDune],
            pagina: 1,
            totalResultados: 1,
            totalPaginas: 1,
          },
        }),
      });
    }

    if (url.pathname === '/api/titulos/pelicula/1') {
      return Promise.resolve({ ok: true, json: async () => ({ data: detalleDune }) });
    }

    if (url.pathname === '/api/titulos/pelicula/1/disponibilidad') {
      return Promise.resolve({
        ok: true,
        json: async () => ({ data: { region: 'AR', ofertas: [], enlaceTmdb: null } }),
      });
    }

    throw new Error(`URL no mockeada: ${url.pathname}`);
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('entrada a la aplicación', () => {
  it('sin sesión lleva al inicio de sesión', async () => {
    configurarFetch();

    const router = renderRoute(RUTAS.INICIO);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(RUTAS.INICIAR_SESION);
  });

  it('con sesión lleva al buscador', async () => {
    configurarFetch({ user: { id: 'u1', email: 'ana@mail.com' } });

    const router = renderRoute(RUTAS.INICIO);

    await waitFor(() => expect(router.state.location.pathname).toBe(RUTAS.BUSQUEDA));
    expect(await screen.findByLabelText('Título')).toBeInTheDocument();
  });

  it('conserva una búsqueda compartida aunque no haya sesión', async () => {
    configurarFetch();

    const router = renderRoute(`${RUTAS.INICIO}?q=Dune`);

    await waitFor(() => expect(router.state.location.pathname).toBe(RUTAS.BUSQUEDA));
    expect(router.state.location.search).toBe('?q=Dune');
  });

  it('desde el inicio de sesión permite explorar sin cuenta', async () => {
    configurarFetch();
    const user = userEvent.setup();
    const router = renderRoute(RUTAS.INICIAR_SESION);

    await user.click(await screen.findByRole('link', { name: 'Explorar sin cuenta' }));

    expect(router.state.location.pathname).toBe(RUTAS.BUSQUEDA);
    expect(screen.getByLabelText('Título')).toBeInTheDocument();
  });
});

describe('router de la aplicación', () => {
  it('navega de una tarjeta a la ficha y restaura la búsqueda desde la URL al volver', async () => {
    const fetchMock = configurarFetch();
    const user = userEvent.setup();

    renderRoute(RUTAS.BUSQUEDA);

    await user.type(screen.getByLabelText('Título'), 'Dune');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByRole('heading', { level: 3, name: 'Dune' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Ver detalle de Dune' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Dune' })).toBeInTheDocument();
    expect(screen.getAllByText(/Datos de títulos provistos por/)).toHaveLength(1);

    await user.click(screen.getByRole('link', { name: 'Volver a la búsqueda' }));
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Resultados para “Dune”' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('Dune');
    expect(screen.getByRole('heading', { level: 3, name: 'Dune' })).toBeInTheDocument();

    const llamadasDeBusqueda = fetchMock.mock.calls.filter(([input]) => {
      const url = new URL(input.toString(), window.location.origin);
      return url.pathname === '/api/busqueda';
    });
    expect(llamadasDeBusqueda).toHaveLength(2);
  }, 10_000);

  it('restaura la búsqueda y su desplazamiento al usar Atrás del navegador', async () => {
    const fetchMock = configurarFetch();
    const user = userEvent.setup();
    let scrollPosition = 0;
    vi.stubGlobal('scrollY', 0);
    vi.stubGlobal(
      'scrollTo',
      vi.fn((_x, y) => {
        scrollPosition = y;
        window.scrollY = y;
      }),
    );

    const router = renderRoute(RUTAS.BUSQUEDA);

    await user.type(screen.getByLabelText('Título'), 'Dune');
    await user.click(screen.getByRole('button', { name: 'Filtros' }));
    await user.click(screen.getByRole('radio', { name: 'Películas' }));
    await user.type(screen.getByLabelText('Año'), '2021');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByRole('heading', { level: 3, name: 'Dune' })).toBeInTheDocument();

    scrollPosition = 640;
    window.scrollY = scrollPosition;
    await user.click(screen.getByRole('link', { name: 'Ver detalle de Dune' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Dune' })).toBeInTheDocument();
    await waitFor(() => expect(scrollPosition).toBe(0));

    await act(async () => {
      await router.navigate(-1);
    });

    expect(await screen.findByRole('heading', { level: 3, name: 'Dune' })).toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('Dune');
    await user.click(screen.getByRole('button', { name: /^Filtros/ }));
    expect(screen.getByRole('radio', { name: 'Películas' })).toBeChecked();
    expect(screen.getByLabelText('Año')).toHaveValue(2021);
    expect(screen.getByText('Mostrando 1 de 1 título')).toBeInTheDocument();
    await waitFor(() => expect(scrollPosition).toBe(640));

    const llamadasDeBusqueda = fetchMock.mock.calls.filter(([input]) => {
      const url = new URL(input.toString(), window.location.origin);
      return url.pathname === '/api/busqueda';
    });
    expect(llamadasDeBusqueda).toHaveLength(2);
  });
});
