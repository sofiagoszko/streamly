import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import { ApiError, request } from '../../services/api.service.js';
import { renderRoute } from '../../test/renderRoute.jsx';

vi.mock('../../services/api.service.js', async (importOriginal) => ({
  ...(await importOriginal()),
  request: vi.fn(),
}));

const TOKEN = 'token-del-enlace';

function mockApi({ activar = async () => undefined } = {}) {
  request.mockImplementation(async (path, options) => {
    if (path === '/auth/session') {
      return null;
    }
    if (path === '/region') {
      return { region: 'AR' };
    }
    if (path === '/titulos/destacados') {
      return [];
    }
    if (path === '/auth/account-activation') {
      return activar(options);
    }
    throw new Error(`Ruta no esperada en el test: ${path}`);
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  mockApi();
});

describe('Activar la cuenta', () => {
  it('activa la cuenta una sola vez con el token del enlace e invita a iniciar sesión', async () => {
    renderRoute(`/activar-cuenta#token=${TOKEN}`);

    expect(await screen.findByRole('heading', { name: '¡Cuenta activada!' })).toBeInTheDocument();
    expect(screen.getByText('Ya podés iniciar sesión :D')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute(
      'href',
      '/iniciar-sesion',
    );
    expect(request).toHaveBeenCalledWith('/auth/account-activation', {
      method: 'POST',
      body: { token: TOKEN },
    });
    expect(request.mock.calls.filter(([path]) => path === '/auth/account-activation')).toHaveLength(
      1,
    );
  });

  it('si el enlace venció ofrece registrarse de nuevo', async () => {
    mockApi({
      activar: async () => {
        throw new ApiError({ status: 400, code: 'INVALID_LINK', message: 'El enlace venció' });
      },
    });
    renderRoute(`/activar-cuenta#token=${TOKEN}`);

    expect(await screen.findByRole('heading', { name: 'Este enlace venció' })).toBeInTheDocument();
    expect(screen.getByText(/Si ya activaste tu cuenta, iniciá sesión/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Registrarme de nuevo' })).toHaveAttribute(
      'href',
      '/registro',
    );
  });

  it('sin token muestra que el enlace no sirve y no llama a la API', async () => {
    renderRoute('/activar-cuenta');

    expect(await screen.findByRole('heading', { name: 'Este enlace venció' })).toBeInTheDocument();
    expect(request).not.toHaveBeenCalledWith('/auth/account-activation', expect.anything());
  });

  it('muestra el error si la API falla', async () => {
    mockApi({
      activar: async () => {
        throw new ApiError({
          status: 502,
          code: 'EXTERNAL_SERVICE',
          message: 'No se pudo consultar el servicio de autenticación',
        });
      },
    });
    renderRoute(`/activar-cuenta#token=${TOKEN}`);

    expect(
      await screen.findByRole('heading', { name: 'No pudimos activar tu cuenta' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('No se pudo consultar el servicio de autenticación'),
    ).toBeInTheDocument();
  });
});
