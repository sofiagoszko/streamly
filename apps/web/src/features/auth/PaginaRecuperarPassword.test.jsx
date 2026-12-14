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

function mockApi({
  recuperar = async () => undefined,
  abrir = async () => undefined,
  restablecer = async () => undefined,
} = {}) {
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
    if (path === '/auth/password-recovery') {
      return recuperar(options);
    }
    if (path === '/auth/password-reset/verify') {
      return abrir(options);
    }
    if (path === '/auth/password-reset') {
      return restablecer(options);
    }
    throw new Error(`Ruta no esperada en el test: ${path}`);
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  mockApi();
});

describe('Recuperar contraseña', () => {
  it('se llega desde el inicio de sesión', async () => {
    const user = userEvent.setup();
    renderRoute('/iniciar-sesion');

    await user.click(await screen.findByRole('link', { name: '¿Olvidaste tu contraseña?' }));

    expect(
      await screen.findByRole('heading', { name: 'Recuperá tu contraseña' }),
    ).toBeInTheDocument();
  });

  it('pide el enlace y muestra la confirmación', async () => {
    const user = userEvent.setup();
    renderRoute('/recuperar-contrasena');

    await user.type(await screen.findByLabelText('Mail'), 'ana@mail.com');
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    expect(request).toHaveBeenCalledWith('/auth/password-recovery', {
      method: 'POST',
      body: { email: 'ana@mail.com' },
    });
    expect(await screen.findByRole('heading', { name: 'Revisá tu mail' })).toBeInTheDocument();
    expect(screen.getByText(/Si hay una cuenta con ese mail/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a iniciar sesión' })).toHaveAttribute(
      'href',
      '/iniciar-sesion',
    );
  });

  it('permite volver a pedir el enlace si no llegó', async () => {
    const user = userEvent.setup();
    renderRoute('/recuperar-contrasena');

    await user.type(await screen.findByLabelText('Mail'), 'ana@mail.com');
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }));
    await user.click(await screen.findByRole('button', { name: 'Reenviar enlace' }));

    expect(screen.getByRole('button', { name: 'Enviar enlace' })).toBeInTheDocument();
  });

  it('no envía un mail inválido', async () => {
    const user = userEvent.setup();
    renderRoute('/recuperar-contrasena');

    await user.type(await screen.findByLabelText('Mail'), 'no-es-un-mail');
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    expect(await screen.findByText('Ingresá un mail válido')).toBeInTheDocument();
    expect(request).not.toHaveBeenCalledWith('/auth/password-recovery', expect.anything());
  });

  it('muestra el error si no se pudo pedir el enlace', async () => {
    mockApi({
      recuperar: async () => {
        throw new ApiError({ status: 0, code: 'NETWORK', message: 'No pudimos conectarnos.' });
      },
    });
    const user = userEvent.setup();
    renderRoute('/recuperar-contrasena');

    await user.type(await screen.findByLabelText('Mail'), 'ana@mail.com');
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectarnos.');
    expect(screen.queryByRole('heading', { name: 'Revisá tu mail' })).not.toBeInTheDocument();
  });
});

describe('Contraseña nueva', { timeout: 10_000 }, () => {
  async function guardarPassword(user, password = 'Nueva#2026') {
    await user.type(await screen.findByLabelText('Contraseña nueva'), password);
    await user.type(screen.getByLabelText('Repetí la contraseña'), password);
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));
  }

  it('abre el enlace al cargar y guarda la contraseña con la sesión que abrió', async () => {
    const user = userEvent.setup();
    renderRoute(`/restablecer-contrasena#token=${TOKEN}`);

    await guardarPassword(user);

    expect(request).toHaveBeenCalledWith('/auth/password-reset/verify', {
      method: 'POST',
      body: { token: TOKEN },
    });
    expect(request).toHaveBeenCalledWith('/auth/password-reset', {
      method: 'POST',
      body: { password: 'Nueva#2026' },
    });
    expect(
      await screen.findByRole('heading', { name: 'Tu contraseña se actualizó' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute(
      'href',
      '/iniciar-sesion',
    );
  });

  it('si el enlace ya se usó ofrece pedir otro sin mostrar el formulario', async () => {
    mockApi({
      abrir: async () => {
        throw new ApiError({ status: 400, code: 'INVALID_LINK', message: 'El enlace venció' });
      },
    });
    renderRoute(`/restablecer-contrasena#token=${TOKEN}`);

    expect(await screen.findByRole('heading', { name: 'Este enlace venció' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Contraseña nueva')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Pedir un enlace nuevo' })).toHaveAttribute(
      'href',
      '/recuperar-contrasena',
    );
    expect(screen.getByRole('link', { name: 'Volver a iniciar sesión' })).toHaveAttribute(
      'href',
      '/iniciar-sesion',
    );
  });

  it('si la contraseña es rechazada deja probar otra sin pedir un enlace nuevo', async () => {
    const restablecer = vi
      .fn()
      .mockRejectedValueOnce(
        new ApiError({
          status: 400,
          code: 'PASSWORD_REJECTED',
          message: 'Tu contraseña nueva tiene que ser distinta de la anterior.',
        }),
      )
      .mockResolvedValueOnce(undefined);
    mockApi({ restablecer });
    const user = userEvent.setup();
    renderRoute(`/restablecer-contrasena#token=${TOKEN}`);

    await guardarPassword(user, 'Anterior#2026');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tu contraseña nueva tiene que ser distinta de la anterior.',
    );

    await user.clear(screen.getByLabelText('Contraseña nueva'));
    await user.clear(screen.getByLabelText('Repetí la contraseña'));
    await guardarPassword(user);

    expect(
      await screen.findByRole('heading', { name: 'Tu contraseña se actualizó' }),
    ).toBeInTheDocument();
    expect(restablecer).toHaveBeenLastCalledWith({
      method: 'POST',
      body: { password: 'Nueva#2026' },
    });
    expect(
      request.mock.calls.filter(([path]) => path === '/auth/password-reset/verify'),
    ).toHaveLength(1);
  });

  it('sin token muestra que el enlace no sirve', async () => {
    renderRoute('/restablecer-contrasena');

    expect(await screen.findByRole('heading', { name: 'Este enlace venció' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Contraseña nueva')).not.toBeInTheDocument();
  });

  it('no envía si las contraseñas no coinciden', async () => {
    const user = userEvent.setup();
    renderRoute(`/restablecer-contrasena#token=${TOKEN}`);

    await user.type(await screen.findByLabelText('Contraseña nueva'), 'Nueva#2026');
    await user.type(screen.getByLabelText('Repetí la contraseña'), 'Otra#2026');
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByText('Las contraseñas no coinciden')).toBeInTheDocument();
    expect(request).not.toHaveBeenCalledWith('/auth/password-reset', expect.anything());
  });
});
