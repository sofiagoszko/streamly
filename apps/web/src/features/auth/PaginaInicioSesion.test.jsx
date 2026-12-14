import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError, request } from '../../services/api.service.js';
import { renderRoute } from '../../test/renderRoute.jsx';

vi.mock('../../services/api.service.js', async (importOriginal) => ({
  ...(await importOriginal()),
  request: vi.fn(),
}));

const USUARIO = { id: 'u1', email: 'ana@mail.com' };

function mockApi({ session = null, signIn, destacados = async () => [] } = {}) {
  request.mockImplementation(async (path) => {
    if (path === '/auth/session') {
      return session;
    }
    if (path === '/region') {
      return { region: 'AR' };
    }
    if (path === '/titulos/destacados') {
      return destacados();
    }
    if (path === '/auth/sign-in') {
      return signIn();
    }
    throw new Error(`Ruta no esperada en el test: ${path}`);
  });
}

async function ingresar(user, password = 'Segura#2026') {
  await user.type(await screen.findByLabelText('Mail'), 'ana@mail.com');
  await user.type(screen.getByLabelText('Contraseña'), password);
  await user.click(screen.getByRole('button', { name: 'Ingresar' }));
}

beforeEach(() => {
  vi.resetAllMocks();
  mockApi({ signIn: async () => ({ user: USUARIO }) });
});

describe('Inicio de sesión (E4HU2)', () => {
  it('inicia sesión y lleva al inicio', async () => {
    const user = userEvent.setup();
    renderRoute('/iniciar-sesion');

    await ingresar(user);

    expect(
      await screen.findByRole('heading', { name: 'Una búsqueda. Todas tus plataformas.' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Menú de la cuenta de ana@mail.com' }),
    ).toBeInTheDocument();
  }, 10_000);

  it('muestra un mensaje genérico si las credenciales no son correctas', async () => {
    mockApi({
      signIn: async () => {
        throw new ApiError({
          status: 401,
          code: 'UNAUTHENTICATED',
          message: 'El mail o la contraseña no son correctos',
        });
      },
    });
    const user = userEvent.setup();
    renderRoute('/iniciar-sesion');

    await ingresar(user, 'Incorrecta#1');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El mail o la contraseña no son correctos',
    );
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('explica qué hacer si la cuenta todavía no está activada', async () => {
    mockApi({
      signIn: async () => {
        throw new ApiError({
          status: 401,
          code: 'ACCOUNT_NOT_ACTIVATED',
          message: 'Tu cuenta todavía no está activada. Abrí el enlace que te mandamos por mail.',
        });
      },
    });
    const user = userEvent.setup();
    renderRoute('/iniciar-sesion');

    await ingresar(user, 'Segura#2026');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tu cuenta todavía no está activada.',
    );
  });

  it('pide completar los campos antes de enviar', async () => {
    const user = userEvent.setup();
    renderRoute('/iniciar-sesion');

    await user.click(await screen.findByRole('button', { name: 'Ingresar' }));

    expect(screen.getByText('Ingresá un mail válido')).toBeInTheDocument();
    expect(screen.getByText('Ingresá tu contraseña')).toBeInTheDocument();
    expect(screen.getByLabelText('Mail')).toHaveFocus();
  });

  it('permite ver la contraseña que se escribe', async () => {
    const user = userEvent.setup();
    renderRoute('/iniciar-sesion');

    const campo = await screen.findByLabelText('Contraseña');
    expect(campo).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));

    expect(campo).toHaveAttribute('type', 'text');
  });

  it('ofrece crear una cuenta o explorar sin cuenta, con la atribución completa', async () => {
    renderRoute('/iniciar-sesion');

    expect(await screen.findByRole('link', { name: 'Crear cuenta' })).toHaveAttribute(
      'href',
      '/registro',
    );
    expect(screen.getByRole('link', { name: 'Explorar sin cuenta' })).toHaveAttribute(
      'href',
      '/buscar',
    );
    expect(screen.getByText(/no está avalado ni certificado por TMDB/)).toBeInTheDocument();
  });

  it('muestra de fondo los pósters destacados', async () => {
    mockApi({
      destacados: async () => [
        {
          posterUrlChica: 'https://image.tmdb.org/t/p/w185/dune.jpg',
          posterUrlGrande: 'https://image.tmdb.org/t/p/w342/dune.jpg',
        },
      ],
    });
    renderRoute('/iniciar-sesion');

    await waitFor(() =>
      expect(
        document.querySelector('img[src="https://image.tmdb.org/t/p/w185/dune.jpg"]'),
      ).toBeInTheDocument(),
    );
    expect(
      document.querySelector('source[srcset="https://image.tmdb.org/t/p/w342/dune.jpg"]'),
    ).toBeInTheDocument();
  });

  it('si los pósters no cargan, igual muestra el formulario', async () => {
    mockApi({
      destacados: async () => {
        throw new ApiError({ status: 502, code: 'EXTERNAL_SERVICE', message: 'Falló TMDB' });
      },
    });
    renderRoute('/iniciar-sesion');

    expect(await screen.findByRole('button', { name: 'Ingresar' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(document.querySelector('img[src*="image.tmdb.org"]')).not.toBeInTheDocument();
  });

  it('si ya hay sesión iniciada, lleva al inicio', async () => {
    mockApi({ session: { user: USUARIO } });
    renderRoute('/iniciar-sesion');

    expect(
      await screen.findByRole('heading', { name: 'Una búsqueda. Todas tus plataformas.' }),
    ).toBeInTheDocument();
  });
});
