import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthApiError, AuthSessionMissingError } from '@supabase/supabase-js';
import { SignJWT, base64url as codificar, errors, generateKeyPair } from 'jose';
import { supabaseAdmin, createAuthClient } from '../config/supabase.config.js';
import { JWT_CONFIG, supabaseJwks } from '../config/jwt.config.js';
import {
  ConflictError,
  ExternalServiceError,
  InactiveAccountError,
  PasswordRejectedError,
  RateLimitError,
} from '../errors/index.js';
import * as authRepository from './auth.repository.js';

vi.mock('../config/supabase.config.js', () => {
  const authClient = {
    getUser: vi.fn(),
    signInWithPassword: vi.fn(),
    refreshSession: vi.fn(),
    verifyOtp: vi.fn(),
  };
  return {
    supabaseAdmin: {
      auth: {
        admin: {
          signOut: vi.fn(),
          generateLink: vi.fn(),
          getUserById: vi.fn(),
          updateUserById: vi.fn(),
          listUsers: vi.fn(),
        },
      },
    },
    createAuthClient: vi.fn(() => authClient),
  };
});

vi.mock('../config/jwt.config.js', async (importOriginal) => ({
  ...(await importOriginal()),
  supabaseJwks: vi.fn(),
}));

const authClient = createAuthClient();
const IP = '203.0.113.7';

const base64url = (objeto) => codificar.encode(JSON.stringify(objeto));

const LIMITE = new AuthApiError('Request rate limit reached', 429, 'over_request_rate_limit');
const CAIDO = new AuthApiError('Internal error', 500, 'unexpected_failure');

function fallo(error) {
  return { data: { user: null, session: null }, error };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('iniciarSesionConPassword', () => {
  it('consulta a Supabase con la IP del usuario', async () => {
    authClient.signInWithPassword.mockResolvedValue(
      fallo(new AuthApiError('Invalid login credentials', 400, 'invalid_credentials')),
    );

    await authRepository.iniciarSesionConPassword('a@mail.com', 'x', IP);

    expect(createAuthClient).toHaveBeenCalledExactlyOnceWith(IP);
  });

  it('devuelve null solo si las credenciales no coinciden', async () => {
    authClient.signInWithPassword.mockResolvedValue(
      fallo(new AuthApiError('Invalid login credentials', 400, 'invalid_credentials')),
    );

    await expect(authRepository.iniciarSesionConPassword('a@mail.com', 'x')).resolves.toBeNull();
  });

  it('lanza InactiveAccountError si la cuenta no está activada', async () => {
    authClient.signInWithPassword.mockResolvedValue(
      fallo(new AuthApiError('Email not confirmed', 400, 'email_not_confirmed')),
    );

    await expect(authRepository.iniciarSesionConPassword('a@mail.com', 'x')).rejects.toBeInstanceOf(
      InactiveAccountError,
    );
  });

  it('lanza RateLimitError si Supabase limita las solicitudes', async () => {
    authClient.signInWithPassword.mockResolvedValue(fallo(LIMITE));

    await expect(authRepository.iniciarSesionConPassword('a@mail.com', 'x')).rejects.toBeInstanceOf(
      RateLimitError,
    );
  });

  it('lanza ExternalServiceError ante otros errores 4xx', async () => {
    authClient.signInWithPassword.mockResolvedValue(
      fallo(new AuthApiError('Unprocessable', 422, 'validation_failed')),
    );

    await expect(authRepository.iniciarSesionConPassword('a@mail.com', 'x')).rejects.toBeInstanceOf(
      ExternalServiceError,
    );
  });
});

describe('obtenerUsuarioPorToken', () => {
  // Header y payload válidos con una firma cualquiera: alcanza para que jose pida la clave.
  const TOKEN = [{ alg: 'ES256', kid: 'k1' }, { sub: 'u1' }, 'firma']
    .map((parte) => (typeof parte === 'string' ? parte : base64url(parte)))
    .join('.');

  async function firmarToken() {
    const { privateKey, publicKey } = await generateKeyPair('ES256');
    supabaseJwks.mockResolvedValue(publicKey);
    return new SignJWT({})
      .setProtectedHeader({ alg: 'ES256' })
      .setSubject('u1')
      .setIssuer(JWT_CONFIG.ISSUER)
      .setAudience(JWT_CONFIG.AUDIENCE)
      .setExpirationTime('1h')
      .sign(privateKey);
  }

  it('descarta un token mal firmado sin consultar a Supabase Auth', async () => {
    supabaseJwks.mockRejectedValue(new errors.JWKSNoMatchingKey());

    await expect(authRepository.obtenerUsuarioPorToken(TOKEN)).resolves.toBeNull();
    expect(supabaseJwks).toHaveBeenCalledOnce();
    expect(authClient.getUser).not.toHaveBeenCalled();
  });

  it('devuelve el usuario si la sesión sigue abierta', async () => {
    const token = await firmarToken();
    authClient.getUser.mockResolvedValue({
      data: { user: { id: 'u1', email: 'ana@mail.com', role: 'authenticated' } },
      error: null,
    });

    await expect(authRepository.obtenerUsuarioPorToken(token, IP)).resolves.toEqual({
      id: 'u1',
      email: 'ana@mail.com',
    });
    expect(authClient.getUser).toHaveBeenCalledWith(token);
    expect(createAuthClient).toHaveBeenCalledExactlyOnceWith(IP);
  });

  it.each([
    ['la sesión se cerró', new AuthSessionMissingError()],
    ['el usuario se borró', new AuthApiError('User not found', 403, 'user_not_found')],
  ])('devuelve null con un token vigente si %s', async (_caso, error) => {
    const token = await firmarToken();
    authClient.getUser.mockResolvedValue(fallo(error));

    await expect(authRepository.obtenerUsuarioPorToken(token)).resolves.toBeNull();
  });

  it.each([
    ['RateLimitError si Supabase limita las solicitudes', LIMITE, RateLimitError],
    ['ExternalServiceError si Supabase está caído', CAIDO, ExternalServiceError],
  ])('lanza %s, sin dar la sesión por cerrada', async (_caso, error, Esperado) => {
    const token = await firmarToken();
    authClient.getUser.mockResolvedValue(fallo(error));

    await expect(authRepository.obtenerUsuarioPorToken(token)).rejects.toBeInstanceOf(Esperado);
  });

  it('lanza ExternalServiceError si no puede obtener las claves públicas', async () => {
    supabaseJwks.mockRejectedValue(new errors.JWKSTimeout());

    await expect(authRepository.obtenerUsuarioPorToken(TOKEN)).rejects.toBeInstanceOf(
      ExternalServiceError,
    );
  });
});

describe('refrescarSesion', () => {
  it('devuelve null si el refresh token no es válido', async () => {
    authClient.refreshSession.mockResolvedValue(
      fallo(new AuthApiError('Invalid Refresh Token', 400, 'refresh_token_not_found')),
    );

    await expect(authRepository.refrescarSesion('revocado', IP)).resolves.toBeNull();
    expect(createAuthClient).toHaveBeenCalledExactlyOnceWith(IP);
  });

  it('lanza RateLimitError en lugar de tratar la sesión como inválida', async () => {
    authClient.refreshSession.mockResolvedValue(fallo(LIMITE));

    await expect(authRepository.refrescarSesion('refresh')).rejects.toBeInstanceOf(RateLimitError);
  });
});

describe('cerrarSesion', () => {
  it('devuelve true si revocó la sesión', async () => {
    supabaseAdmin.auth.admin.signOut.mockResolvedValue({ data: null, error: null });

    await expect(authRepository.cerrarSesion('token')).resolves.toBe(true);
  });

  it('devuelve false si el access token venció', async () => {
    supabaseAdmin.auth.admin.signOut.mockResolvedValue(
      fallo(new AuthApiError('invalid JWT: token is expired', 403, 'bad_jwt')),
    );

    await expect(authRepository.cerrarSesion('vencido')).resolves.toBe(false);
  });

  it('devuelve false si la sesión ya no existe en Supabase', async () => {
    supabaseAdmin.auth.admin.signOut.mockResolvedValue(fallo(new AuthSessionMissingError()));

    await expect(authRepository.cerrarSesion('revocado')).resolves.toBe(false);
  });

  it('lanza el error si Supabase falla', async () => {
    supabaseAdmin.auth.admin.signOut.mockResolvedValue(fallo(CAIDO));

    await expect(authRepository.cerrarSesion('token')).rejects.toBeInstanceOf(ExternalServiceError);
  });

  it('revoca todas las sesiones con el alcance global', async () => {
    supabaseAdmin.auth.admin.signOut.mockResolvedValue({ data: null, error: null });

    await authRepository.cerrarSesion('token', authRepository.ALCANCE_SESION.GLOBAL);

    expect(supabaseAdmin.auth.admin.signOut).toHaveBeenCalledWith('token', 'global');
  });
});

describe('generarEnlace', () => {
  const { RECUPERACION, CAMBIO_MAIL, ACTIVACION } = authRepository.TIPO_ENLACE;

  it('devuelve el token sin mandar mails', async () => {
    supabaseAdmin.auth.admin.generateLink.mockResolvedValue({
      data: { properties: { hashed_token: 'hash' }, user: {} },
      error: null,
    });

    await expect(authRepository.generarEnlace(RECUPERACION, { email: 'a@mail.com' })).resolves.toBe(
      'hash',
    );
    expect(supabaseAdmin.auth.admin.generateLink).toHaveBeenCalledWith({
      type: 'recovery',
      email: 'a@mail.com',
    });
  });

  it('devuelve null si no hay una cuenta con ese mail', async () => {
    supabaseAdmin.auth.admin.generateLink.mockResolvedValue(
      fallo(new AuthApiError('User not found', 404, 'user_not_found')),
    );

    await expect(
      authRepository.generarEnlace(RECUPERACION, { email: 'nadie@mail.com' }),
    ).resolves.toBeNull();
  });

  it('lanza ConflictError si el mail nuevo ya está en uso', async () => {
    supabaseAdmin.auth.admin.generateLink.mockResolvedValue(
      fallo(new AuthApiError('Email exists', 422, 'email_exists')),
    );

    await expect(
      authRepository.generarEnlace(CAMBIO_MAIL, { email: 'a@mail.com', nuevoEmail: 'b@mail.com' }),
    ).rejects.toBeInstanceOf(ConflictError);
    expect(supabaseAdmin.auth.admin.generateLink).toHaveBeenCalledWith({
      type: 'email_change_new',
      email: 'a@mail.com',
      newEmail: 'b@mail.com',
    });
  });

  it('crea la cuenta sin activar y sin contraseña y devuelve el token de activación', async () => {
    supabaseAdmin.auth.admin.generateLink.mockResolvedValue({
      data: { properties: { hashed_token: 'hash' }, user: {} },
      error: null,
    });

    await expect(authRepository.generarEnlace(ACTIVACION, { email: 'a@mail.com' })).resolves.toBe(
      'hash',
    );
    expect(supabaseAdmin.auth.admin.generateLink).toHaveBeenCalledWith({
      type: 'invite',
      email: 'a@mail.com',
    });
  });

  it('lanza ConflictError si la cuenta ya está activada', async () => {
    supabaseAdmin.auth.admin.generateLink.mockResolvedValue(
      fallo(new AuthApiError('Email exists', 422, 'email_exists')),
    );

    await expect(
      authRepository.generarEnlace(ACTIVACION, { email: 'a@mail.com' }),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});

describe('listarUsuariosSinActivar', () => {
  const CORTE = new Date('2026-12-07T00:00:00Z');
  const usuario = (id, { creado, confirmado = null }) => ({
    id,
    created_at: creado,
    email_confirmed_at: confirmado,
  });

  it('recorre todas las páginas y devuelve solo las cuentas sin activar anteriores al corte', async () => {
    const primeraPagina = Array.from({ length: 1000 }, (_, i) =>
      usuario(`activa-${i}`, {
        creado: '2026-01-01T00:00:00Z',
        confirmado: '2026-01-01T00:05:00Z',
      }),
    );
    primeraPagina[0] = usuario('vieja', { creado: '2026-12-01T00:00:00Z' });
    supabaseAdmin.auth.admin.listUsers
      .mockResolvedValueOnce({ data: { users: primeraPagina }, error: null })
      .mockResolvedValueOnce({
        data: {
          users: [
            usuario('reciente', { creado: '2026-12-10T00:00:00Z' }),
            usuario('otra-vieja', { creado: '2026-11-01T00:00:00Z' }),
          ],
        },
        error: null,
      });

    await expect(authRepository.listarUsuariosSinActivar(CORTE)).resolves.toEqual([
      'vieja',
      'otra-vieja',
    ]);
    expect(supabaseAdmin.auth.admin.listUsers).toHaveBeenNthCalledWith(2, {
      page: 2,
      perPage: 1000,
    });
  });

  it('lanza ExternalServiceError si Supabase Auth falla', async () => {
    supabaseAdmin.auth.admin.listUsers.mockResolvedValue(fallo(CAIDO));

    await expect(authRepository.listarUsuariosSinActivar(CORTE)).rejects.toBeInstanceOf(
      ExternalServiceError,
    );
  });
});

describe('obtenerEmail', () => {
  it('devuelve el mail del usuario', async () => {
    supabaseAdmin.auth.admin.getUserById.mockResolvedValue({
      data: { user: { id: 'u1', email: 'ana@mail.com' } },
      error: null,
    });

    await expect(authRepository.obtenerEmail('u1')).resolves.toBe('ana@mail.com');
    expect(supabaseAdmin.auth.admin.getUserById).toHaveBeenCalledWith('u1');
  });

  it('devuelve null si el usuario ya no existe', async () => {
    supabaseAdmin.auth.admin.getUserById.mockResolvedValue(
      fallo(new AuthApiError('User not found', 404, 'user_not_found')),
    );

    await expect(authRepository.obtenerEmail('u1')).resolves.toBeNull();
  });

  it('lanza ExternalServiceError si Supabase Auth falla', async () => {
    supabaseAdmin.auth.admin.getUserById.mockResolvedValue(fallo(CAIDO));

    await expect(authRepository.obtenerEmail('u1')).rejects.toBeInstanceOf(ExternalServiceError);
  });
});

describe('verificarEnlace', () => {
  it('devuelve null si el enlace venció o ya se usó', async () => {
    authClient.verifyOtp.mockResolvedValue(
      fallo(new AuthApiError('Token has expired or is invalid', 403, 'otp_expired')),
    );

    await expect(
      authRepository.verificarEnlace(authRepository.TIPO_ENLACE.RECUPERACION, 'hash', IP),
    ).resolves.toBeNull();
    expect(createAuthClient).toHaveBeenCalledExactlyOnceWith(IP);
  });

  it('lanza ExternalServiceError si Supabase falla', async () => {
    authClient.verifyOtp.mockResolvedValue(fallo(CAIDO));

    await expect(
      authRepository.verificarEnlace(authRepository.TIPO_ENLACE.CAMBIO_MAIL, 'hash'),
    ).rejects.toBeInstanceOf(ExternalServiceError);
  });
});

describe('actualizarUsuario', () => {
  it.each([
    ['same_password', 'Tu contraseña nueva tiene que ser distinta de la anterior.'],
    ['weak_password', 'Esa contraseña no es segura. Probá con otra.'],
  ])('lanza PasswordRejectedError si Supabase responde %s', async (codigo, mensaje) => {
    supabaseAdmin.auth.admin.updateUserById.mockResolvedValue(
      fallo(new AuthApiError('Rechazada', 422, codigo)),
    );

    const error = await authRepository
      .actualizarUsuario('u1', { password: 'Nueva#2026' })
      .catch((e) => e);

    expect(error).toBeInstanceOf(PasswordRejectedError);
    expect(error.message).toBe(mensaje);
  });

  it('lanza ExternalServiceError si Supabase Auth falla', async () => {
    supabaseAdmin.auth.admin.updateUserById.mockResolvedValue(fallo(CAIDO));

    await expect(
      authRepository.actualizarUsuario('u1', { password: 'Nueva#2026' }),
    ).rejects.toBeInstanceOf(ExternalServiceError);
  });
});
