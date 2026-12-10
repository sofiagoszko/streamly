import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { request } from '../services/api.service.js';
import { renderRoute } from '../test/renderRoute.jsx';

vi.mock('../services/api.service.js', async (importOriginal) => ({
  ...(await importOriginal()),
  request: vi.fn(),
}));

vi.mock('../features/administracion/PaginaAdministracion.jsx', () => {
  throw new Error('No se pudo descargar el módulo');
});

const ADMIN = { id: 'u2', email: 'admin@mail.com', esAdmin: true };

function mockApi() {
  request.mockImplementation(async (path) => {
    if (path === '/auth/session') {
      return { user: ADMIN };
    }
    if (path === '/region') {
      return { region: 'AR', source: 'ip' };
    }
    if (path === '/plataformas' || path === '/plataformas/propias') {
      return [];
    }
    throw new Error(`Ruta no esperada en el test: ${path}`);
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('ErrorPage', () => {
  it('si una pantalla no se puede cargar, muestra el error dentro del sitio y permite recargar', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { ...globalThis.location, reload });
    mockApi();
    renderRoute('/admin/metricas');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Algo salió mal' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Recargar la página' }));

    expect(reload).toHaveBeenCalledOnce();
  });
});
