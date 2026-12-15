import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { ROL_USUARIO } from '@buscador/shared/constants';
import { createApp } from '../app.js';
import * as authRepository from '../repositories/auth.repository.js';
import * as intentoLoginRepository from '../repositories/intentoLogin.repository.js';
import * as perfilRepository from '../repositories/perfil.repository.js';
import * as emailService from '../services/email.service.js';
import {
  ConflictError,
  DatabaseError,
  ExternalServiceError,
  InactiveAccountError,
  PasswordRejectedError,
  RateLimitError,
} from '../errors/index.js';
import {
  RATE_LIMIT_CAMBIO_CUENTA,
  RATE_LIMIT_INICIO_SESION,
  RATE_LIMIT_RECUPERACION,
  RATE_LIMIT_REGISTRO,
  RATE_LIMIT_SESION,
} from '../config/cuenta.config.js';
import { USUARIO } from '../test/fixtures.js';
import { createLinkProof } from '../utils/linkProof.js';

// La base es compartida: los tests nunca llegan a Supabase
vi.mock('../repositories/auth.repository.js');
vi.mock('../repositories/intentoLogin.repository.js');
vi.mock('../repositories/perfil.repository.js');
vi.mock('../services/email.service.js');

const SESION = {
  accessToken: 'access-de-prueba',
  refreshToken: 'refresh-de-prueba',
  expiresIn: 3600,
  user: USUARIO,
};
const PASSWORD_VALIDA = 'Segura#2026';
// El front recibe el usuario con el dato de si es administrador
const USUARIO_SESION = { ...USUARIO, esAdmin: false };

function cookiesDe(res) {
  return (res.headers['set-cookie'] ?? []).join(';');
}

// Los límites por IP, los cooldowns y el cupo diario viven en memoria del módulo: cada test
// corre en un día distinto para no heredar lo que gastaron los anteriores
const UN_DIA_MS = 24 * 60 * 60 * 1000;
let diasTranscurridos = 0;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2030, 0, 1) + diasTranscurridos++ * 2 * UN_DIA_MS);
});

afterEach(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  intentoLoginRepository.obtenerBloqueo.mockResolvedValue(null);
  intentoLoginRepository.registrarFallido.mockResolvedValue(null);
  perfilRepository.obtenerRol.mockResolvedValue(ROL_USUARIO.USUARIO);
});

describe('POST /api/auth/sign-up', () => {
  it('crea la cuenta inactiva, manda el enlace de activación y no inicia sesión', async () => {
    authRepository.generarEnlace.mockResolvedValue(TOKEN_ENLACE);

    const res = await request(createApp())
      .post('/api/auth/sign-up')
      .send({ email: 'nueva@mail.com' });

    expect(res.status).toBe(202);
    expect(authRepository.generarEnlace).toHaveBeenCalledWith(expect.anything(), {
      email: 'nueva@mail.com',
    });
    expect(emailService.enviarActivacionCuenta).toHaveBeenCalledWith(
      'nueva@mail.com',
      expect.stringContaining(`/activar-cuenta#token=${TOKEN_ENLACE}`),
    );
    expect(cookiesDe(res)).toBe('');
  });

  it('no deja elegir la contraseña al registrarse: la ignora aunque venga', async () => {
    authRepository.generarEnlace.mockResolvedValue(TOKEN_ENLACE);

    const res = await request(createApp())
      .post('/api/auth/sign-up')
      .send({ email: 'con-password@mail.com', password: PASSWORD_VALIDA });

    expect(res.status).toBe(202);
    expect(authRepository.generarEnlace).toHaveBeenCalledWith(expect.anything(), {
      email: 'con-password@mail.com',
    });
  });

  it('no vuelve a mandar el enlace si se registra el mismo mail dentro del cooldown', async () => {
    authRepository.generarEnlace.mockResolvedValue(TOKEN_ENLACE);
    const app = createApp();

    await request(app).post('/api/auth/sign-up').send({ email: 'repetida@mail.com' });
    const res = await request(app).post('/api/auth/sign-up').send({ email: 'Repetida@mail.com' });

    expect(res.status).toBe(202);
    expect(emailService.enviarActivacionCuenta).toHaveBeenCalledTimes(1);
  });

  it('responde 202 igual si el mail ya tiene una cuenta activa y le avisa por mail', async () => {
    authRepository.generarEnlace.mockRejectedValue(new ConflictError());

    const res = await request(createApp())
      .post('/api/auth/sign-up')
      .send({ email: 'activada@mail.com' });

    expect(res.status).toBe(202);
    expect(emailService.enviarActivacionCuenta).not.toHaveBeenCalled();
    expect(emailService.enviarAvisoCuentaExistente).toHaveBeenCalledWith(
      'activada@mail.com',
      expect.stringMatching(/\/iniciar-sesion$/),
    );
    expect(cookiesDe(res)).toBe('');
  });

  it('responde 502 si no se pudo mandar el mail', async () => {
    authRepository.generarEnlace.mockResolvedValue(TOKEN_ENLACE);
    emailService.enviarActivacionCuenta.mockRejectedValue(
      new ExternalServiceError('el servicio de mails', new Error('caído')),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(createApp())
      .post('/api/auth/sign-up')
      .send({ email: 'sin-mail@mail.com' });

    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('EXTERNAL_SERVICE');
  });

  it('rechaza con 400 un mail inválido', async () => {
    const res = await request(createApp())
      .post('/api/auth/sign-up')
      .send({ email: 'no-es-un-mail' });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('email');
    expect(authRepository.generarEnlace).not.toHaveBeenCalled();
  });
});

describe('POST /api/auth/sign-in', () => {
  it('inicia la sesión, guarda las cookies y reinicia el contador de intentos', async () => {
    authRepository.iniciarSesionConPassword.mockResolvedValue(SESION);

    const res = await request(createApp())
      .post('/api/auth/sign-in')
      .send({ email: USUARIO.email, password: PASSWORD_VALIDA });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { user: USUARIO_SESION } });
    expect(cookiesDe(res)).toMatch(/access_token=access-de-prueba/);
    expect(intentoLoginRepository.limpiar).toHaveBeenCalledWith(USUARIO.email);
  });

  it('devuelve esAdmin true al administrador, para que el front no tenga que recargar', async () => {
    authRepository.iniciarSesionConPassword.mockResolvedValue(SESION);
    perfilRepository.obtenerRol.mockResolvedValue(ROL_USUARIO.ADMINISTRADOR);

    const res = await request(createApp())
      .post('/api/auth/sign-in')
      .send({ email: USUARIO.email, password: PASSWORD_VALIDA });

    expect(res.body).toEqual({ data: { user: { ...USUARIO, esAdmin: true } } });
  });

  it('responde 401 con un mensaje genérico si las credenciales no coinciden', async () => {
    authRepository.iniciarSesionConPassword.mockResolvedValue(null);

    const res = await request(createApp())
      .post('/api/auth/sign-in')
      .send({ email: USUARIO.email, password: 'Incorrecta#1' });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('El mail o la contraseña no son correctos');
    expect(intentoLoginRepository.registrarFallido).toHaveBeenCalledWith(USUARIO.email, 5, 15);
    expect(cookiesDe(res)).toBe('');
    const registro = console.warn.mock.calls[0][0];
    expect(JSON.parse(registro)).toMatchObject({ type: 'security', event: 'SIGN_IN_FAILED' });
    expect(registro).not.toContain(USUARIO.email);
  });

  it('responde 401 si la cuenta no está activada, sin contarlo como intento fallido', async () => {
    authRepository.iniciarSesionConPassword.mockRejectedValue(new InactiveAccountError());

    const res = await request(createApp())
      .post('/api/auth/sign-in')
      .send({ email: USUARIO.email, password: PASSWORD_VALIDA });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('ACCOUNT_NOT_ACTIVATED');
    expect(intentoLoginRepository.registrarFallido).not.toHaveBeenCalled();
    expect(cookiesDe(res)).toBe('');
  });

  it('responde 429 cuando el intento fallido bloquea el mail', async () => {
    authRepository.iniciarSesionConPassword.mockResolvedValue(null);
    intentoLoginRepository.registrarFallido.mockResolvedValue(new Date(Date.now() + 15 * 60_000));

    const res = await request(createApp())
      .post('/api/auth/sign-in')
      .send({ email: USUARIO.email, password: 'Incorrecta#1' });

    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('TOO_MANY_ATTEMPTS');
    expect(res.body.error.message).toMatch(/15 minutos/);
  });

  it('responde 429 sin consultar a Supabase si el mail ya está bloqueado', async () => {
    intentoLoginRepository.obtenerBloqueo.mockResolvedValue(new Date(Date.now() + 60_000));

    const res = await request(createApp())
      .post('/api/auth/sign-in')
      .send({ email: USUARIO.email, password: PASSWORD_VALIDA });

    expect(res.status).toBe(429);
    expect(res.body.error.message).toMatch(/1 minuto\./);
    expect(authRepository.iniciarSesionConPassword).not.toHaveBeenCalled();
  });

  it('no cuenta como intento fallido el límite de solicitudes de Supabase', async () => {
    authRepository.iniciarSesionConPassword.mockRejectedValue(new RateLimitError());

    const res = await request(createApp())
      .post('/api/auth/sign-in')
      .send({ email: USUARIO.email, password: PASSWORD_VALIDA });

    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    expect(intentoLoginRepository.registrarFallido).not.toHaveBeenCalled();
  });
});

describe('GET /api/auth/session', () => {
  it('devuelve data null si no hay sesión', async () => {
    const res = await request(createApp()).get('/api/auth/session');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: null });
  });

  it('devuelve el usuario si el access token es válido', async () => {
    authRepository.obtenerUsuarioPorToken.mockResolvedValue(USUARIO);

    const res = await request(createApp())
      .get('/api/auth/session')
      .set('Cookie', 'access_token=access-de-prueba');

    expect(res.body).toEqual({ data: { user: USUARIO_SESION } });
    expect(perfilRepository.obtenerRol).toHaveBeenCalledWith(USUARIO.id);
  });

  it('indica esAdmin true si el usuario tiene rol de administrador', async () => {
    authRepository.obtenerUsuarioPorToken.mockResolvedValue(USUARIO);
    perfilRepository.obtenerRol.mockResolvedValue(ROL_USUARIO.ADMINISTRADOR);

    const res = await request(createApp())
      .get('/api/auth/session')
      .set('Cookie', 'access_token=access-de-prueba');

    expect(res.body).toEqual({ data: { user: { ...USUARIO, esAdmin: true } } });
  });

  it('indica esAdmin false si el usuario no tiene perfil', async () => {
    authRepository.obtenerUsuarioPorToken.mockResolvedValue(USUARIO);
    perfilRepository.obtenerRol.mockResolvedValue(null);

    const res = await request(createApp())
      .get('/api/auth/session')
      .set('Cookie', 'access_token=access-de-prueba');

    expect(res.body).toEqual({ data: { user: USUARIO_SESION } });
  });

  it('mantiene la sesión con esAdmin false si falla la consulta del rol, y lo registra', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const errorBase = new DatabaseError(new Error('caída'));
    authRepository.obtenerUsuarioPorToken.mockResolvedValue(USUARIO);
    perfilRepository.obtenerRol.mockRejectedValue(errorBase);

    const res = await request(createApp())
      .get('/api/auth/session')
      .set('Cookie', 'access_token=access-de-prueba');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { user: USUARIO_SESION } });
    expect(consoleError).toHaveBeenCalledWith(expect.any(String), {
      usuarioId: USUARIO.id,
      error: errorBase,
    });
    consoleError.mockRestore();
  });

  it('no consulta el rol si no hay sesión', async () => {
    await request(createApp()).get('/api/auth/session');

    expect(perfilRepository.obtenerRol).not.toHaveBeenCalled();
  });

  it('renueva las cookies con el refresh token si el access token venció', async () => {
    authRepository.obtenerUsuarioPorToken.mockResolvedValue(null);
    authRepository.refrescarSesion.mockResolvedValue({ ...SESION, accessToken: 'access-nuevo' });

    const res = await request(createApp())
      .get('/api/auth/session')
      .set('Cookie', 'access_token=vencido; refresh_token=refresh-de-prueba');

    expect(res.body).toEqual({ data: { user: USUARIO_SESION } });
    expect(cookiesDe(res)).toMatch(/access_token=access-nuevo/);
  });

  it('renueva una sola vez si llegan dos requests simultáneos con el mismo refresh token', async () => {
    // La renovación recién termina cuando el segundo request ya llegó
    let terminarRenovacion;
    authRepository.refrescarSesion.mockReturnValue(
      new Promise((resolve) => {
        terminarRenovacion = resolve;
      }),
    );
    let consultas = 0;
    authRepository.obtenerUsuarioPorToken.mockImplementation(async () => {
      consultas += 1;
      if (consultas === 2) {
        setImmediate(() => terminarRenovacion({ ...SESION, accessToken: 'access-nuevo' }));
      }
      return null;
    });
    const app = createApp();
    const pedirSesion = () =>
      request(app)
        .get('/api/auth/session')
        .set('Cookie', 'access_token=vencido; refresh_token=refresh-simultaneo');

    const [primera, segunda] = await Promise.all([pedirSesion(), pedirSesion()]);

    expect(authRepository.refrescarSesion).toHaveBeenCalledTimes(1);
    expect(primera.body).toEqual({ data: { user: USUARIO_SESION } });
    expect(segunda.body).toEqual({ data: { user: USUARIO_SESION } });
    expect(cookiesDe(segunda)).toMatch(/access_token=access-nuevo/);
  });

  it('no borra las cookies si Supabase limita las solicitudes', async () => {
    authRepository.obtenerUsuarioPorToken.mockRejectedValue(new RateLimitError());

    const res = await request(createApp())
      .get('/api/auth/session')
      .set('Cookie', 'access_token=access-de-prueba; refresh_token=refresh-de-prueba');

    expect(res.status).toBe(429);
    expect(cookiesDe(res)).toBe('');
    expect(authRepository.refrescarSesion).not.toHaveBeenCalled();
  });
});

describe('POST /api/auth/sign-out', () => {
  it('cierra la sesión y borra las cookies', async () => {
    authRepository.cerrarSesion.mockResolvedValue(true);

    const res = await request(createApp())
      .post('/api/auth/sign-out')
      .set('Cookie', 'access_token=access-de-prueba; refresh_token=refresh-de-prueba');

    expect(res.status).toBe(204);
    expect(authRepository.cerrarSesion).toHaveBeenCalledWith('access-de-prueba');
    expect(authRepository.refrescarSesion).not.toHaveBeenCalled();
    expect(cookiesDe(res)).toMatch(/access_token=;/);
    expect(cookiesDe(res)).toMatch(/refresh_token=;/);
  });

  it('renueva la sesión para revocar el refresh token si el access token venció', async () => {
    authRepository.cerrarSesion.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    authRepository.refrescarSesion.mockResolvedValue({ ...SESION, accessToken: 'access-nuevo' });

    const res = await request(createApp())
      .post('/api/auth/sign-out')
      .set('Cookie', 'access_token=vencido; refresh_token=refresh-de-prueba');

    expect(res.status).toBe(204);
    expect(authRepository.refrescarSesion).toHaveBeenCalledWith(
      'refresh-de-prueba',
      expect.any(String),
    );
    expect(authRepository.cerrarSesion).toHaveBeenLastCalledWith('access-nuevo');
    expect(cookiesDe(res)).not.toMatch(/access_token=access-nuevo/);
  });

  it('revoca con el refresh token aunque ya no haya access token', async () => {
    authRepository.refrescarSesion.mockResolvedValue({ ...SESION, accessToken: 'access-nuevo' });
    authRepository.cerrarSesion.mockResolvedValue(true);

    const res = await request(createApp())
      .post('/api/auth/sign-out')
      .set('Cookie', 'refresh_token=refresh-de-prueba');

    expect(res.status).toBe(204);
    expect(authRepository.cerrarSesion).toHaveBeenCalledWith('access-nuevo');
  });

  it('informa el error pero igual borra las cookies si la revocación falla', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    authRepository.cerrarSesion.mockRejectedValue(new ExternalServiceError('de autenticación'));

    const res = await request(createApp())
      .post('/api/auth/sign-out')
      .set('Cookie', 'access_token=access-de-prueba; refresh_token=refresh-de-prueba');

    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('EXTERNAL_SERVICE');
    expect(cookiesDe(res)).toMatch(/access_token=;/);
    expect(cookiesDe(res)).toMatch(/refresh_token=;/);
    consoleError.mockRestore();
  });
});

const COOKIES_SESION = 'access_token=access-de-prueba; refresh_token=refresh-de-prueba';
const TOKEN_ENLACE = 'token-del-enlace';

function conSesion(usuario = USUARIO) {
  authRepository.obtenerUsuarioPorToken.mockResolvedValue(usuario);
}

const SESION_ENLACE = {
  ...SESION,
  accessToken: 'access-del-enlace',
  refreshToken: 'refresh-del-enlace',
};

function cookiesEnlace(proof = createLinkProof(USUARIO.id)) {
  return `link_access_token=access-del-enlace; link_refresh_token=refresh-del-enlace; link_proof=${proof}`;
}

describe.each([
  ['activación', '/api/auth/account-activation', 'ACTIVACION'],
  ['recuperación', '/api/auth/password-reset', 'RECUPERACION'],
])('enlace de %s', (_nombre, ruta, tipo) => {
  describe(`POST ${ruta}/verify`, () => {
    it('gasta el token al abrir el enlace y guarda su sesión en cookies propias, sin iniciar sesión', async () => {
      authRepository.verificarEnlace.mockResolvedValue({
        user: USUARIO,
        appMetadata: {},
        sesion: SESION_ENLACE,
      });

      const res = await request(createApp()).post(`${ruta}/verify`).send({ token: TOKEN_ENLACE });

      expect(res.status).toBe(204);
      expect(authRepository.verificarEnlace).toHaveBeenCalledWith(
        authRepository.TIPO_ENLACE[tipo],
        TOKEN_ENLACE,
        expect.any(String),
      );
      expect(cookiesDe(res)).toMatch(/link_access_token=access-del-enlace;[^;]*Max-Age=1800/);
      expect(cookiesDe(res)).toMatch(/link_proof=\d+\.[\w-]+;[^;]*Max-Age=1800/);
      expect(cookiesDe(res)).toMatch(/Path=\/api\/auth/);
      expect(cookiesDe(res)).toMatch(/HttpOnly/);
      expect(cookiesDe(res)).toMatch(/SameSite=Strict/);
      expect(cookiesDe(res)).not.toMatch(/(^|;\s*)access_token=/);
      expect(authRepository.actualizarUsuario).not.toHaveBeenCalled();
    });

    it('responde 400 INVALID_LINK si el enlace venció o ya se usó, sin dejar cookies', async () => {
      authRepository.verificarEnlace.mockResolvedValue(null);

      const res = await request(createApp()).post(`${ruta}/verify`).send({ token: TOKEN_ENLACE });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_LINK');
      expect(cookiesDe(res)).toBe('');
    });

    it('rechaza un pedido sin token', async () => {
      const res = await request(createApp()).post(`${ruta}/verify`).send({});

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION');
      expect(authRepository.verificarEnlace).not.toHaveBeenCalled();
    });
  });

  describe(`POST ${ruta}`, () => {
    it('guarda la contraseña con la sesión del enlace, cierra todas las sesiones y borra sus cookies', async () => {
      authRepository.obtenerUsuarioPorToken.mockResolvedValue(USUARIO);
      authRepository.cerrarSesion.mockResolvedValue(true);

      const res = await request(createApp())
        .post(ruta)
        .set('Cookie', cookiesEnlace())
        .send({ password: PASSWORD_VALIDA });

      expect(res.status).toBe(204);
      expect(authRepository.obtenerUsuarioPorToken).toHaveBeenCalledWith(
        'access-del-enlace',
        expect.any(String),
      );
      expect(authRepository.actualizarUsuario).toHaveBeenCalledWith(USUARIO.id, {
        password: PASSWORD_VALIDA,
      });
      expect(authRepository.cerrarSesion).toHaveBeenCalledWith('access-del-enlace', 'global');
      expect(intentoLoginRepository.limpiar).toHaveBeenCalledWith(USUARIO.email);
      expect(cookiesDe(res)).toMatch(/link_access_token=;/);
      expect(cookiesDe(res)).toMatch(/link_refresh_token=;/);
      expect(cookiesDe(res)).toMatch(/link_proof=;/);
    });

    it('rechaza una sesión común copiada en las cookies del enlace', async () => {
      authRepository.obtenerUsuarioPorToken.mockResolvedValue(USUARIO);

      const res = await request(createApp())
        .post(ruta)
        .set('Cookie', 'link_access_token=access-de-prueba; link_refresh_token=refresh-de-prueba')
        .send({ password: PASSWORD_VALIDA });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_LINK');
      expect(authRepository.actualizarUsuario).not.toHaveBeenCalled();
    });

    it('rechaza la prueba del enlace de otro usuario', async () => {
      authRepository.obtenerUsuarioPorToken.mockResolvedValue(USUARIO);

      const res = await request(createApp())
        .post(ruta)
        .set('Cookie', cookiesEnlace(createLinkProof('otro-usuario')))
        .send({ password: PASSWORD_VALIDA });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_LINK');
      expect(authRepository.actualizarUsuario).not.toHaveBeenCalled();
    });

    it('responde 400 INVALID_LINK sin la sesión del enlace y no cambia nada', async () => {
      const res = await request(createApp()).post(ruta).send({ password: PASSWORD_VALIDA });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_LINK');
      expect(authRepository.actualizarUsuario).not.toHaveBeenCalled();
    });

    it('si Supabase rechaza la contraseña deja reintentar con la misma sesión del enlace', async () => {
      authRepository.obtenerUsuarioPorToken.mockResolvedValue(USUARIO);
      authRepository.actualizarUsuario.mockRejectedValue(
        new PasswordRejectedError('Esa contraseña no es segura. Probá con otra.'),
      );

      const res = await request(createApp())
        .post(ruta)
        .set('Cookie', cookiesEnlace())
        .send({ password: PASSWORD_VALIDA });

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual({
        code: 'PASSWORD_REJECTED',
        message: 'Esa contraseña no es segura. Probá con otra.',
      });
      expect(authRepository.cerrarSesion).not.toHaveBeenCalled();
      expect(cookiesDe(res)).toBe('');
    });

    it('responde 204 aunque no se puedan cerrar las sesiones ni limpiar los intentos', async () => {
      authRepository.obtenerUsuarioPorToken.mockResolvedValue(USUARIO);
      authRepository.cerrarSesion.mockRejectedValue(
        new ExternalServiceError('el servicio de autenticación', new Error('caído')),
      );
      intentoLoginRepository.limpiar.mockRejectedValue(new DatabaseError(new Error('caída')));
      vi.spyOn(console, 'error').mockImplementation(() => {});

      const res = await request(createApp())
        .post(ruta)
        .set('Cookie', cookiesEnlace())
        .send({ password: PASSWORD_VALIDA });

      expect(res.status).toBe(204);
      expect(authRepository.actualizarUsuario).toHaveBeenCalledWith(USUARIO.id, {
        password: PASSWORD_VALIDA,
      });
    });

    it('rechaza una contraseña que no cumple los requisitos', async () => {
      const res = await request(createApp())
        .post(ruta)
        .set('Cookie', cookiesEnlace())
        .send({ password: 'debil' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION');
      expect(authRepository.actualizarUsuario).not.toHaveBeenCalled();
    });
  });
});

it('restablecer la contraseña también cierra la sesión de este navegador', async () => {
  authRepository.obtenerUsuarioPorToken.mockResolvedValue(USUARIO);
  authRepository.cerrarSesion.mockResolvedValue(true);

  const res = await request(createApp())
    .post('/api/auth/password-reset')
    .set('Cookie', cookiesEnlace())
    .send({ password: PASSWORD_VALIDA });

  expect(res.status).toBe(204);
  expect(cookiesDe(res)).toMatch(/(^|;\s*)access_token=;/);
  expect(cookiesDe(res)).toMatch(/(^|;\s*)refresh_token=;/);
});

it('la contraseña de la cuenta es la elegida al activar aunque alguien se haya registrado antes con ese mail', async () => {
  authRepository.generarEnlace.mockResolvedValue(TOKEN_ENLACE);
  authRepository.obtenerUsuarioPorToken.mockResolvedValue(USUARIO);
  const app = createApp();

  await request(app)
    .post('/api/auth/sign-up')
    .send({ email: 'disputada@mail.com', password: 'Atacante#2026' });
  const res = await request(app)
    .post('/api/auth/account-activation')
    .set('Cookie', cookiesEnlace())
    .send({ password: PASSWORD_VALIDA });

  expect(res.status).toBe(204);
  expect(JSON.stringify(authRepository.generarEnlace.mock.calls)).not.toContain('Atacante');
  expect(authRepository.actualizarUsuario).toHaveBeenCalledTimes(1);
  expect(authRepository.actualizarUsuario).toHaveBeenCalledWith(USUARIO.id, {
    password: PASSWORD_VALIDA,
  });
});

describe('POST /api/auth/password-recovery', () => {
  it('manda el enlace por mail si la cuenta existe', async () => {
    authRepository.generarEnlace.mockResolvedValue(TOKEN_ENLACE);
    emailService.enviarRecuperacionPassword.mockResolvedValue();

    const res = await request(createApp())
      .post('/api/auth/password-recovery')
      .send({ email: 'existe@mail.com' });

    expect(res.status).toBe(202);
    await vi.waitFor(() =>
      expect(emailService.enviarRecuperacionPassword).toHaveBeenCalledWith(
        'existe@mail.com',
        expect.stringContaining(`/restablecer-contrasena#token=${TOKEN_ENLACE}`),
      ),
    );
  });

  it('responde igual si el mail no está registrado y no manda nada', async () => {
    authRepository.generarEnlace.mockResolvedValue(null);

    const res = await request(createApp())
      .post('/api/auth/password-recovery')
      .send({ email: 'no-existe@mail.com' });

    expect(res.status).toBe(202);
    expect(res.body).toEqual({});
    await vi.waitFor(() => expect(authRepository.generarEnlace).toHaveBeenCalled());
    expect(emailService.enviarRecuperacionPassword).not.toHaveBeenCalled();
  });

  it('no manda otro mail si se pide de nuevo enseguida', async () => {
    authRepository.generarEnlace.mockResolvedValue(TOKEN_ENLACE);
    emailService.enviarRecuperacionPassword.mockResolvedValue();
    const app = createApp();

    await request(app).post('/api/auth/password-recovery').send({ email: 'repetido@mail.com' });
    const res = await request(app)
      .post('/api/auth/password-recovery')
      .send({ email: 'Repetido@mail.com' });

    expect(res.status).toBe(202);
    await vi.waitFor(() => expect(emailService.enviarRecuperacionPassword).toHaveBeenCalled());
    expect(emailService.enviarRecuperacionPassword).toHaveBeenCalledTimes(1);
  });

  it('rechaza con 400 un mail inválido', async () => {
    const res = await request(createApp())
      .post('/api/auth/password-recovery')
      .send({ email: 'no-es-un-mail' });

    expect(res.status).toBe(400);
    expect(authRepository.generarEnlace).not.toHaveBeenCalled();
  });

  it('responde 429 si desde la misma IP se piden demasiados enlaces', async () => {
    authRepository.generarEnlace.mockResolvedValue(null);
    const app = createApp();

    let res;
    for (let i = 0; i <= RATE_LIMIT_RECUPERACION.maxRequests; i++) {
      res = await request(app)
        .post('/api/auth/password-recovery')
        .send({ email: `persona${i}@mail.com` });
    }

    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('POST /api/auth/password-change', () => {
  const PASSWORD_NUEVA = 'Nueva#2026';

  it('cambia la contraseña, cierra las otras sesiones y deja una sesión nueva', async () => {
    conSesion();
    authRepository.iniciarSesionConPassword
      .mockResolvedValueOnce(SESION)
      .mockResolvedValueOnce({ ...SESION, accessToken: 'access-nuevo' });
    authRepository.cerrarSesion.mockResolvedValue(true);

    const res = await request(createApp())
      .post('/api/auth/password-change')
      .set('Cookie', COOKIES_SESION)
      .send({ currentPassword: PASSWORD_VALIDA, newPassword: PASSWORD_NUEVA });

    expect(res.status).toBe(204);
    expect(authRepository.actualizarUsuario).toHaveBeenCalledWith(USUARIO.id, {
      password: PASSWORD_NUEVA,
    });
    expect(authRepository.cerrarSesion).toHaveBeenCalledWith('access-de-prueba', 'global');
    expect(cookiesDe(res)).toMatch(/access_token=access-nuevo/);
    const registro = console.warn.mock.calls[0][0];
    expect(JSON.parse(registro)).toMatchObject({
      type: 'security',
      event: 'PASSWORD_CHANGED',
      path: '/api/auth/password-change',
      userId: USUARIO.id,
    });
    expect(registro).not.toContain(USUARIO.email);
  });

  it('cierra las otras sesiones con los tokens renovados si el access token venció', async () => {
    authRepository.obtenerUsuarioPorToken.mockResolvedValue(null);
    authRepository.refrescarSesion.mockResolvedValue({ ...SESION, accessToken: 'access-renovado' });
    authRepository.iniciarSesionConPassword.mockResolvedValue(SESION);
    authRepository.cerrarSesion.mockResolvedValue(true);

    const res = await request(createApp())
      .post('/api/auth/password-change')
      .set('Cookie', 'access_token=vencido; refresh_token=refresh-de-prueba')
      .send({ currentPassword: PASSWORD_VALIDA, newPassword: PASSWORD_NUEVA });

    expect(res.status).toBe(204);
    expect(authRepository.cerrarSesion).toHaveBeenCalledWith('access-renovado', 'global');
    expect(authRepository.cerrarSesion).not.toHaveBeenCalledWith('vencido', 'global');
  });

  it('responde 403 si la contraseña actual no es correcta y no la cambia', async () => {
    conSesion();
    authRepository.iniciarSesionConPassword.mockResolvedValue(null);

    const res = await request(createApp())
      .post('/api/auth/password-change')
      .set('Cookie', COOKIES_SESION)
      .send({ currentPassword: 'Incorrecta#1', newPassword: PASSWORD_NUEVA });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(intentoLoginRepository.registrarFallido).toHaveBeenCalled();
    expect(authRepository.actualizarUsuario).not.toHaveBeenCalled();
  });

  it('rechaza una contraseña nueva igual a la actual', async () => {
    conSesion();

    const res = await request(createApp())
      .post('/api/auth/password-change')
      .set('Cookie', COOKIES_SESION)
      .send({ currentPassword: PASSWORD_VALIDA, newPassword: PASSWORD_VALIDA });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('newPassword');
  });

  it('responde 401 sin sesión', async () => {
    const res = await request(createApp())
      .post('/api/auth/password-change')
      .send({ currentPassword: PASSWORD_VALIDA, newPassword: PASSWORD_NUEVA });

    expect(res.status).toBe(401);
  });
});

describe('POST /api/auth/email-change', () => {
  const NUEVO_EMAIL = 'nuevo@mail.com';
  const OTRO_USUARIO = { ...USUARIO, id: 'b7d8e1c2-0000-4000-8000-000000000002' };
  const USUARIO_REPETIDO = { ...USUARIO, id: 'b7d8e1c2-0000-4000-8000-000000000003' };

  it('verifica la contraseña y manda el enlace al mail nuevo', async () => {
    conSesion(OTRO_USUARIO);
    authRepository.iniciarSesionConPassword.mockResolvedValue(SESION);
    authRepository.generarEnlace.mockResolvedValue(TOKEN_ENLACE);

    const res = await request(createApp())
      .post('/api/auth/email-change')
      .set('Cookie', COOKIES_SESION)
      .send({ email: NUEVO_EMAIL, password: PASSWORD_VALIDA });

    expect(res.status).toBe(202);
    expect(authRepository.actualizarUsuario).toHaveBeenCalledWith(OTRO_USUARIO.id, {
      appMetadata: { mail_anterior: OTRO_USUARIO.email },
    });
    expect(emailService.enviarConfirmacionCambioMail).toHaveBeenCalledWith(
      NUEVO_EMAIL,
      expect.stringContaining(`/confirmar-mail#token=${TOKEN_ENLACE}`),
    );
  });

  it('responde 429 si se pide otro cambio de mail enseguida y no manda otro mail', async () => {
    conSesion(USUARIO_REPETIDO);
    authRepository.iniciarSesionConPassword.mockResolvedValue(SESION);
    authRepository.generarEnlace.mockResolvedValue(TOKEN_ENLACE);
    const app = createApp();

    await request(app)
      .post('/api/auth/email-change')
      .set('Cookie', COOKIES_SESION)
      .send({ email: NUEVO_EMAIL, password: PASSWORD_VALIDA });
    const res = await request(app)
      .post('/api/auth/email-change')
      .set('Cookie', COOKIES_SESION)
      .send({ email: 'otro@mail.com', password: PASSWORD_VALIDA });

    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    expect(authRepository.generarEnlace).toHaveBeenCalledTimes(1);
    expect(emailService.enviarConfirmacionCambioMail).toHaveBeenCalledTimes(1);
  });

  it('responde 409 si el mail ya está en uso y no manda nada', async () => {
    conSesion();
    authRepository.iniciarSesionConPassword.mockResolvedValue(SESION);
    authRepository.generarEnlace.mockRejectedValue(new ConflictError('No podés usar ese mail'));

    const res = await request(createApp())
      .post('/api/auth/email-change')
      .set('Cookie', COOKIES_SESION)
      .send({ email: NUEVO_EMAIL, password: PASSWORD_VALIDA });

    expect(res.status).toBe(409);
    expect(emailService.enviarConfirmacionCambioMail).not.toHaveBeenCalled();
  });

  it('no revela si el mail está en uso cuando la contraseña es incorrecta', async () => {
    conSesion();
    authRepository.iniciarSesionConPassword.mockResolvedValue(null);

    const res = await request(createApp())
      .post('/api/auth/email-change')
      .set('Cookie', COOKIES_SESION)
      .send({ email: NUEVO_EMAIL, password: 'Incorrecta#1' });

    expect(res.status).toBe(403);
    expect(authRepository.generarEnlace).not.toHaveBeenCalled();
  });

  it('rechaza el mail actual', async () => {
    conSesion();

    const res = await request(createApp())
      .post('/api/auth/email-change')
      .set('Cookie', COOKIES_SESION)
      .send({ email: USUARIO.email, password: PASSWORD_VALIDA });

    expect(res.status).toBe(409);
    expect(authRepository.iniciarSesionConPassword).not.toHaveBeenCalled();
  });
});

describe('POST /api/auth/email-change/confirm', () => {
  const NUEVO = { ...USUARIO, email: 'nuevo@mail.com' };

  it('confirma el cambio y avisa al mail anterior', async () => {
    authRepository.verificarEnlace.mockResolvedValue({
      user: NUEVO,
      appMetadata: { mail_anterior: USUARIO.email },
      sesion: null,
    });
    emailService.enviarAvisoCambioMail.mockResolvedValue();

    const res = await request(createApp())
      .post('/api/auth/email-change/confirm')
      .send({ token: TOKEN_ENLACE });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { email: NUEVO.email } });
    expect(emailService.enviarAvisoCambioMail).toHaveBeenCalledWith(USUARIO.email, NUEVO.email);
    expect(authRepository.actualizarUsuario).toHaveBeenCalledWith(USUARIO.id, {
      appMetadata: { mail_anterior: null },
    });
  });

  it('si falla el aviso al mail anterior lo registra sin el mail del destinatario', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const causa = Object.assign(new Error(`Recipient rejected: ${USUARIO.email}`), {
      code: 'EENVELOPE',
    });
    authRepository.verificarEnlace.mockResolvedValue({
      user: NUEVO,
      appMetadata: { mail_anterior: USUARIO.email },
      sesion: null,
    });
    emailService.enviarAvisoCambioMail.mockRejectedValue(
      new ExternalServiceError('el servicio de mails', causa),
    );

    const res = await request(createApp())
      .post('/api/auth/email-change/confirm')
      .send({ token: TOKEN_ENLACE });

    expect(res.status).toBe(200);
    expect(consoleError).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        code: 'EXTERNAL_SERVICE',
        cause: expect.objectContaining({ code: 'EENVELOPE' }),
      }),
    );
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain(USUARIO.email);
    consoleError.mockRestore();
  });

  it('renueva las cookies si la sesión abierta es del mismo usuario', async () => {
    conSesion();
    authRepository.verificarEnlace.mockResolvedValue({
      user: NUEVO,
      appMetadata: {},
      sesion: { ...SESION, accessToken: 'access-con-mail-nuevo', user: NUEVO },
    });

    const res = await request(createApp())
      .post('/api/auth/email-change/confirm')
      .set('Cookie', COOKIES_SESION)
      .send({ token: TOKEN_ENLACE });

    expect(res.status).toBe(200);
    expect(cookiesDe(res)).toMatch(/access_token=access-con-mail-nuevo/);
    expect(authRepository.cerrarSesion).not.toHaveBeenCalled();
  });

  it('revoca la sesión del enlace si se abre sin la sesión del mismo usuario', async () => {
    authRepository.verificarEnlace.mockResolvedValue({
      user: NUEVO,
      appMetadata: {},
      sesion: { ...SESION, accessToken: 'access-del-enlace', user: NUEVO },
    });
    authRepository.cerrarSesion.mockResolvedValue(true);

    const res = await request(createApp())
      .post('/api/auth/email-change/confirm')
      .send({ token: TOKEN_ENLACE });

    expect(res.status).toBe(200);
    expect(authRepository.cerrarSesion).toHaveBeenCalledWith('access-del-enlace');
    expect(cookiesDe(res)).toBe('');
  });

  it('responde 400 INVALID_LINK si el enlace venció o ya se usó', async () => {
    authRepository.verificarEnlace.mockResolvedValue(null);

    const res = await request(createApp())
      .post('/api/auth/email-change/confirm')
      .send({ token: TOKEN_ENLACE });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_LINK');
  });
});

describe('DELETE /api/auth/account', () => {
  it('con la contraseña correcta cierra todas las sesiones, borra la cuenta y las cookies', async () => {
    conSesion();
    authRepository.iniciarSesionConPassword.mockResolvedValue(SESION);
    authRepository.cerrarSesion.mockResolvedValue(true);

    const res = await request(createApp())
      .delete('/api/auth/account')
      .set('Cookie', COOKIES_SESION)
      .send({ password: PASSWORD_VALIDA });

    expect(res.status).toBe(204);
    expect(authRepository.cerrarSesion).toHaveBeenCalledWith('access-de-prueba', 'global');
    expect(authRepository.eliminarUsuario).toHaveBeenCalledWith(USUARIO.id);
    expect(intentoLoginRepository.limpiar).toHaveBeenCalledWith(USUARIO.email);
    expect(cookiesDe(res)).toMatch(/access_token=;/);
    expect(cookiesDe(res)).toMatch(/refresh_token=;/);
  });

  it('no borra nada si la contraseña es incorrecta', async () => {
    conSesion();
    authRepository.iniciarSesionConPassword.mockResolvedValue(null);

    const res = await request(createApp())
      .delete('/api/auth/account')
      .set('Cookie', COOKIES_SESION)
      .send({ password: 'Incorrecta#1' });

    expect(res.status).toBe(403);
    expect(authRepository.eliminarUsuario).not.toHaveBeenCalled();
    expect(cookiesDe(res)).toBe('');
  });

  it('no acepta la confirmación por texto sin contraseña', async () => {
    conSesion();

    const res = await request(createApp())
      .delete('/api/auth/account')
      .set('Cookie', COOKIES_SESION)
      .send({ confirmation: 'ELIMINAR' });

    expect(res.status).toBe(400);
    expect(authRepository.eliminarUsuario).not.toHaveBeenCalled();
  });

  it('responde 401 sin sesión', async () => {
    const res = await request(createApp())
      .delete('/api/auth/account')
      .send({ password: PASSWORD_VALIDA });

    expect(res.status).toBe(401);
    expect(authRepository.eliminarUsuario).not.toHaveBeenCalled();
  });
});

describe('límites por IP de registro e inicio de sesión', () => {
  it.each([
    ['/api/auth/sign-up', RATE_LIMIT_REGISTRO],
    ['/api/auth/sign-in', RATE_LIMIT_INICIO_SESION],
  ])('%s responde 429 si desde la misma IP se superan los intentos', async (ruta, limite) => {
    const app = createApp();

    let res;
    for (let i = 0; i <= limite.maxRequests; i++) {
      res = await request(app).post(ruta).send({ email: 'no-es-un-mail', password: 'x' });
    }

    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    expect(authRepository.generarEnlace).not.toHaveBeenCalled();
    expect(authRepository.iniciarSesionConPassword).not.toHaveBeenCalled();
  });
});

it('GET /api/auth/session responde 429 si desde la misma IP se superan las consultas', async () => {
  const app = createApp();

  let res;
  for (let i = 0; i <= RATE_LIMIT_SESION.maxRequests; i++) {
    res = await request(app).get('/api/auth/session');
  }

  expect(res.status).toBe(429);
  expect(res.body.error.code).toBe('RATE_LIMITED');
});

it('rechaza con 400 un mail o una contraseña de ingreso demasiado largos', async () => {
  const res = await request(createApp())
    .post('/api/auth/sign-in')
    .send({ email: `${'a'.repeat(250)}@mail.com`, password: 'x'.repeat(201) });

  expect(res.status).toBe(400);
  expect(res.body.error.details.map(({ field }) => field)).toEqual(['email', 'password']);
  expect(intentoLoginRepository.obtenerBloqueo).not.toHaveBeenCalled();
});

describe('IP que se informa a Supabase Auth', () => {
  const IP = '203.0.113.7';
  const PROXY_LOCAL = '127.0.0.1/8, ::1/128';
  const COOKIES_VENCIDAS = 'access_token=vencido; refresh_token=refresh-de-prueba';
  const FUNCIONES_CON_IP = [
    'iniciarSesionConPassword',
    'obtenerUsuarioPorToken',
    'refrescarSesion',
    'verificarEnlace',
  ];

  function ipsInformadas() {
    return FUNCIONES_CON_IP.flatMap((nombre) =>
      authRepository[nombre].mock.calls.map((argumentos) => [nombre, argumentos.at(-1)]),
    );
  }

  beforeEach(() => {
    authRepository.iniciarSesionConPassword.mockResolvedValue(SESION);
    authRepository.obtenerUsuarioPorToken.mockImplementation(async (token) =>
      token === 'vencido' ? null : USUARIO,
    );
    authRepository.refrescarSesion.mockResolvedValue(SESION);
    authRepository.cerrarSesion.mockImplementation(async (token) => token !== 'vencido');
    authRepository.generarEnlace.mockResolvedValue(TOKEN_ENLACE);
    authRepository.verificarEnlace.mockResolvedValue({
      user: USUARIO,
      appMetadata: {},
      sesion: SESION_ENLACE,
    });
  });

  it.each([
    {
      caso: 'iniciar sesión',
      metodo: 'post',
      ruta: '/api/auth/sign-in',
      body: { email: USUARIO.email, password: PASSWORD_VALIDA },
      llamadas: ['iniciarSesionConPassword'],
    },
    {
      caso: 'renovar la sesión',
      metodo: 'get',
      ruta: '/api/auth/session',
      cookies: COOKIES_VENCIDAS,
      llamadas: ['obtenerUsuarioPorToken', 'refrescarSesion'],
    },
    {
      caso: 'cerrar una sesión vencida',
      metodo: 'post',
      ruta: '/api/auth/sign-out',
      cookies: COOKIES_VENCIDAS,
      llamadas: ['refrescarSesion'],
    },
    {
      caso: 'abrir el enlace de activación',
      metodo: 'post',
      ruta: '/api/auth/account-activation/verify',
      body: { token: TOKEN_ENLACE },
      llamadas: ['verificarEnlace'],
    },
    {
      caso: 'abrir el enlace de recuperación',
      metodo: 'post',
      ruta: '/api/auth/password-reset/verify',
      body: { token: TOKEN_ENLACE },
      llamadas: ['verificarEnlace'],
    },
    {
      caso: 'cambiar la contraseña',
      metodo: 'post',
      ruta: '/api/auth/password-change',
      cookies: COOKIES_SESION,
      body: { currentPassword: PASSWORD_VALIDA, newPassword: 'Nueva#2026' },
      llamadas: ['iniciarSesionConPassword', 'iniciarSesionConPassword', 'obtenerUsuarioPorToken'],
    },
    {
      caso: 'pedir el cambio de mail',
      metodo: 'post',
      ruta: '/api/auth/email-change',
      cookies: COOKIES_SESION,
      body: { email: 'nuevo@mail.com', password: PASSWORD_VALIDA },
      llamadas: ['iniciarSesionConPassword', 'obtenerUsuarioPorToken'],
    },
    {
      caso: 'confirmar el cambio de mail',
      metodo: 'post',
      ruta: '/api/auth/email-change/confirm',
      cookies: COOKIES_SESION,
      body: { token: TOKEN_ENLACE },
      llamadas: ['obtenerUsuarioPorToken', 'verificarEnlace'],
    },
    {
      caso: 'eliminar la cuenta',
      metodo: 'delete',
      ruta: '/api/auth/account',
      cookies: COOKIES_SESION,
      body: { password: PASSWORD_VALIDA },
      llamadas: ['iniciarSesionConPassword', 'obtenerUsuarioPorToken'],
    },
  ])('al $caso manda la IP del usuario', async ({ metodo, ruta, cookies = '', body, llamadas }) => {
    const app = createApp();
    app.set('trust proxy', PROXY_LOCAL);

    const res = await request(app)
      [metodo](ruta)
      .set('X-Forwarded-For', IP)
      .set('Cookie', cookies)
      .send(body);

    expect(res.status).toBeLessThan(300);
    expect(ipsInformadas()).toEqual(llamadas.map((nombre) => [nombre, IP]));
  });

  it.each(['/api/auth/account-activation', '/api/auth/password-reset'])(
    'al elegir la contraseña en %s manda la IP del usuario',
    async (ruta) => {
      authRepository.obtenerUsuarioPorToken.mockResolvedValue(null);
      const app = createApp();
      app.set('trust proxy', PROXY_LOCAL);

      const res = await request(app)
        .post(ruta)
        .set('X-Forwarded-For', IP)
        .set('Cookie', cookiesEnlace())
        .send({ password: PASSWORD_VALIDA });

      expect(res.status).toBe(204);
      expect(ipsInformadas()).toEqual([
        ['obtenerUsuarioPorToken', IP],
        ['refrescarSesion', IP],
      ]);
    },
  );

  it('ignora los headers de IP que manda el cliente si no hay un proxy de confianza', async () => {
    await request(createApp())
      .post('/api/auth/sign-in')
      .set('X-Forwarded-For', IP)
      .set('X-Real-IP', IP)
      .set('Sb-Forwarded-For', IP)
      .send({ email: USUARIO.email, password: PASSWORD_VALIDA });

    expect(ipsInformadas()).toEqual([
      ['iniciarSesionConPassword', expect.stringMatching(/127\.0\.0\.1|::1/)],
    ]);
  });
});

describe('límites por IP de los cambios de la cuenta', () => {
  it.each([
    ['post', '/api/auth/password-change'],
    ['post', '/api/auth/email-change'],
    ['delete', '/api/auth/account'],
  ])('%s %s responde 429 si desde la misma IP se superan los intentos', async (metodo, ruta) => {
    const app = createApp();

    let res;
    for (let i = 0; i <= RATE_LIMIT_CAMBIO_CUENTA.maxRequests; i++) {
      res = await request(app)[metodo](ruta).send({ password: PASSWORD_VALIDA });
    }

    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
    expect(authRepository.obtenerUsuarioPorToken).not.toHaveBeenCalled();
  });
});
