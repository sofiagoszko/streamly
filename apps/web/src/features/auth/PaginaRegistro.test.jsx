import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError, request } from '../../services/api.service.js';
import { renderRoute } from '../../test/renderRoute.jsx';

vi.mock('../../services/api.service.js', async (importOriginal) => ({
  ...(await importOriginal()),
  request: vi.fn(),
}));

function mockApi({ signUp } = {}) {
  request.mockImplementation(async (path) => {
    if (path === '/auth/session') {
      return null;
    }
    if (path === '/region') {
      return { region: 'AR' };
    }
    if (path === '/titulos/destacados') {
      return [];
    }
    if (path === '/auth/sign-up') {
      return signUp();
    }
    throw new Error(`Ruta no esperada en el test: ${path}`);
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  mockApi({ signUp: async () => undefined });
});

describe('Registro (E4HU2)', () => {
  it('pide solo el mail: la contraseña se elige al activar la cuenta', async () => {
    renderRoute('/registro');

    expect(await screen.findByLabelText('Mail')).toBeInTheDocument();
    expect(screen.queryByLabelText('Contraseña')).not.toBeInTheDocument();
  });

  it('no envía un mail inválido y lleva el foco al campo', async () => {
    const user = userEvent.setup();
    renderRoute('/registro');

    await user.type(await screen.findByLabelText('Mail'), 'no-es-un-mail');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(screen.getByLabelText('Mail')).toHaveFocus();
    expect(screen.getByLabelText('Mail')).toHaveAttribute('aria-invalid', 'true');
    expect(request).not.toHaveBeenCalledWith('/auth/sign-up', expect.anything());
  });

  it('avisa que mandó el mail sin decir si la cuenta ya existía y no inicia sesión', async () => {
    const user = userEvent.setup();
    renderRoute('/registro');

    await user.type(await screen.findByLabelText('Mail'), 'ana@mail.com');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByRole('heading', { name: 'Revisá tu mail' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Te enviamos un mail a ana@mail.com con los pasos para seguir.',
    );
    expect(screen.getByRole('link', { name: 'Ir a iniciar sesión' })).toHaveAttribute(
      'href',
      '/iniciar-sesion',
    );
    expect(request).toHaveBeenCalledWith('/auth/sign-up', {
      method: 'POST',
      body: { email: 'ana@mail.com' },
    });
  });

  it('muestra el error de la API si no se pudo registrar', async () => {
    mockApi({
      signUp: async () => {
        throw new ApiError({
          status: 429,
          code: 'RATE_LIMITED',
          message: 'Hay demasiadas solicitudes en este momento. Probá de nuevo en unos minutos.',
        });
      },
    });
    const user = userEvent.setup();
    renderRoute('/registro');

    await user.type(await screen.findByLabelText('Mail'), 'ana@mail.com');
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByText(/Hay demasiadas solicitudes/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeEnabled();
  });
});
