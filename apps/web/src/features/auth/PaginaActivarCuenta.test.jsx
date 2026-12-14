import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError, request } from '../../services/api.service.js';
import { renderRoute } from '../../test/renderRoute.jsx';

vi.mock('../../services/api.service.js', async (importOriginal) => ({
  ...(await importOriginal()),
  request: vi.fn(),
}));

const TOKEN = 'token-del-enlace';

const ENLACE_USADO = new ApiError({
  status: 400,
  code: 'INVALID_LINK',
  message: 'El enlace venció',
});

function mockApi({ abrir = async () => undefined, activar = async () => undefined } = {}) {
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
    if (path === '/auth/account-activation/verify') {
      return abrir(options);
    }
    if (path === '/auth/account-activation') {
      return activar(options);
    }
    throw new Error(`Ruta no esperada en el test: ${path}`);
  });
}

function llamadasA(path) {
  return request.mock.calls.filter(([llamada]) => llamada === path);
}

function requisito(texto) {
  return screen.getByText(texto).closest('li');
}

async function elegirPassword(user, password = 'Segura#2026', confirmacion = password) {
  await user.type(await screen.findByLabelText('Contraseña nueva'), password);
  await user.type(screen.getByLabelText('Repetí la contraseña'), confirmacion);
  await user.click(screen.getByRole('button', { name: 'Activar cuenta' }));
}

beforeEach(() => {
  vi.resetAllMocks();
  mockApi();
});

describe('Activar la cuenta', { timeout: 10_000 }, () => {
  it('abre el enlace una sola vez al cargar y recién después pide la contraseña', async () => {
    const user = userEvent.setup();
    renderRoute(`/activar-cuenta#token=${TOKEN}`);

    expect(await screen.findByRole('heading', { name: 'Elegí tu contraseña' })).toBeInTheDocument();
    expect(request).toHaveBeenCalledWith('/auth/account-activation/verify', {
      method: 'POST',
      body: { token: TOKEN },
    });
    expect(llamadasA('/auth/account-activation/verify')).toHaveLength(1);
    expect(requisito('Una mayúscula')).toHaveTextContent('(pendiente)');

    await user.type(screen.getByLabelText('Contraseña nueva'), 'Abc');

    expect(requisito('Una mayúscula')).toHaveTextContent('(cumplido)');
    expect(requisito('Un número')).toHaveTextContent('(pendiente)');
  });

  it('si el enlace ya se usó lo avisa al abrirlo, sin mostrar el formulario', async () => {
    mockApi({
      abrir: async () => {
        throw ENLACE_USADO;
      },
    });
    renderRoute(`/activar-cuenta#token=${TOKEN}`);

    expect(await screen.findByRole('heading', { name: 'Este enlace venció' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Contraseña nueva')).not.toBeInTheDocument();
    expect(screen.getByText(/Si ya activaste tu cuenta, iniciá sesión/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Registrarme de nuevo' })).toHaveAttribute(
      'href',
      '/registro',
    );
  });

  it('activa la cuenta con la contraseña elegida, sin volver a mandar el token', async () => {
    const user = userEvent.setup();
    renderRoute(`/activar-cuenta#token=${TOKEN}`);

    await elegirPassword(user);

    expect(
      await screen.findByRole('heading', { name: 'Tu cuenta está activa' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute(
      'href',
      '/iniciar-sesion',
    );
    expect(request).toHaveBeenCalledWith('/auth/account-activation', {
      method: 'POST',
      body: { password: 'Segura#2026' },
    });
  });

  it('no envía si las contraseñas no coinciden', async () => {
    const user = userEvent.setup();
    renderRoute(`/activar-cuenta#token=${TOKEN}`);

    await elegirPassword(user, 'Segura#2026', 'Segura#2027');

    expect(await screen.findByText('Las contraseñas no coinciden')).toBeInTheDocument();
    expect(llamadasA('/auth/account-activation')).toHaveLength(0);
  });

  it('si la contraseña es rechazada deja probar otra sin pedir un enlace nuevo', async () => {
    const activar = vi
      .fn()
      .mockRejectedValueOnce(
        new ApiError({
          status: 400,
          code: 'PASSWORD_REJECTED',
          message: 'Esa contraseña no es segura. Probá con otra.',
        }),
      )
      .mockResolvedValueOnce(undefined);
    mockApi({ activar });
    const user = userEvent.setup();
    renderRoute(`/activar-cuenta#token=${TOKEN}`);

    await elegirPassword(user, 'Filtrada#2026');
    expect(await screen.findByRole('alert')).toHaveTextContent('Esa contraseña no es segura.');

    await user.clear(screen.getByLabelText('Contraseña nueva'));
    await user.clear(screen.getByLabelText('Repetí la contraseña'));
    await elegirPassword(user);

    expect(
      await screen.findByRole('heading', { name: 'Tu cuenta está activa' }),
    ).toBeInTheDocument();
    expect(activar).toHaveBeenCalledTimes(2);
    expect(llamadasA('/auth/account-activation/verify')).toHaveLength(1);
  });

  it('si la sesión del enlace venció mientras completaba el formulario, lo avisa', async () => {
    mockApi({
      activar: async () => {
        throw ENLACE_USADO;
      },
    });
    const user = userEvent.setup();
    renderRoute(`/activar-cuenta#token=${TOKEN}`);

    await elegirPassword(user);

    expect(await screen.findByRole('heading', { name: 'Este enlace venció' })).toBeInTheDocument();
  });

  it('sin token muestra que el enlace no sirve y no llama a la API', async () => {
    renderRoute('/activar-cuenta');

    expect(await screen.findByRole('heading', { name: 'Este enlace venció' })).toBeInTheDocument();
    expect(llamadasA('/auth/account-activation/verify')).toHaveLength(0);
  });

  it('muestra el error si no se pudo abrir el enlace', async () => {
    mockApi({
      abrir: async () => {
        throw new ApiError({
          status: 502,
          code: 'EXTERNAL_SERVICE',
          message: 'No se pudo consultar el servicio de autenticación',
        });
      },
    });
    renderRoute(`/activar-cuenta#token=${TOKEN}`);

    expect(
      await screen.findByRole('heading', { name: 'No pudimos abrir el enlace' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('No se pudo consultar el servicio de autenticación'),
    ).toBeInTheDocument();
  });
});
