import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../config/env.config.js', () => ({ env: { FRONTEND_URL: 'https://streamly.app' } }));
vi.mock('../config/notificaciones.config.js', () => ({
  NOTIFICACIONES_CONFIG: {
    MAX_INTENTOS: 3,
    ESPERA_ENTRE_ENVIOS_MS: 0,
    MAX_ENVIOS_POR_EJECUCION: 3,
  },
}));
vi.mock('../repositories/notificacion.repository.js', () => ({
  listarPorEnviar: vi.fn(),
  marcarEnviadas: vi.fn(),
  marcarFallidas: vi.fn(),
  eliminar: vi.fn(),
}));
vi.mock('../repositories/watchlist.repository.js', () => ({ tieneAvisoActivo: vi.fn() }));
vi.mock('../repositories/auth.repository.js', () => ({ obtenerEmail: vi.fn() }));
vi.mock('./email.service.js', () => ({
  enviarAvisoDisponibilidad: vi.fn(),
  estaConfigurado: vi.fn(),
}));

import { DatabaseError, ExternalServiceError, RateLimitError } from '../errors/index.js';
import * as authRepository from '../repositories/auth.repository.js';
import * as notificacionRepository from '../repositories/notificacion.repository.js';
import * as watchlistRepository from '../repositories/watchlist.repository.js';
import * as emailService from './email.service.js';
import { enviarNotificaciones } from './notificacion.service.js';

const ANA = 'b7d8e1c2-0000-4000-8000-000000000001';
const LUIS = 'b7d8e1c2-0000-4000-8000-000000000002';
const DUNE = { id: 17, tmdbId: 42, tipo: 'pelicula', nombre: 'Dune', anio: 2021 };
const CREADA_EN = '2026-10-27T06:00:00.123456+00:00';

function aviso(
  id,
  {
    usuarioId = ANA,
    titulo = DUNE,
    plataforma = 'Netflix',
    intentos = 0,
    creadaEn = CREADA_EN,
  } = {},
) {
  return {
    id,
    usuarioId,
    region: 'AR',
    intentos,
    creadaEn,
    titulo,
    plataforma: { id: id, nombre: plataforma },
  };
}

function errorDeEnvio() {
  return new ExternalServiceError('el servicio de mails', new Error('550 Mailbox unavailable'));
}

beforeEach(() => {
  vi.resetAllMocks();
  emailService.estaConfigurado.mockReturnValue(true);
  watchlistRepository.tieneAvisoActivo.mockResolvedValue(true);
  authRepository.obtenerEmail.mockImplementation(async (id) =>
    id === ANA ? 'ana@mail.com' : 'luis@mail.com',
  );
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('enviarNotificaciones', () => {
  it('no hace nada si no hay avisos, aunque falte la configuración del mail', async () => {
    emailService.estaConfigurado.mockReturnValue(false);
    notificacionRepository.listarPorEnviar.mockResolvedValue([]);

    await expect(enviarNotificaciones()).resolves.toEqual({
      enviados: 0,
      fallidos: 0,
      descartados: 0,
      pendientes: 0,
      errores: [],
    });
    expect(notificacionRepository.listarPorEnviar).toHaveBeenCalledWith(3);
  });

  it('falla sin tocar los avisos si hay avisos y falta la configuración del mail', async () => {
    emailService.estaConfigurado.mockReturnValue(false);
    notificacionRepository.listarPorEnviar.mockResolvedValue([aviso(1)]);

    await expect(enviarNotificaciones()).rejects.toThrow('SMTP_HOST');
    expect(emailService.enviarAvisoDisponibilidad).not.toHaveBeenCalled();
    expect(notificacionRepository.marcarFallidas).not.toHaveBeenCalled();
  });

  it('manda un mail por usuario y título con todas las plataformas y marca los avisos', async () => {
    notificacionRepository.listarPorEnviar.mockResolvedValue([
      aviso(1, { plataforma: 'Prime Video' }),
      aviso(2, { plataforma: 'Netflix' }),
      aviso(3, { usuarioId: LUIS }),
    ]);

    const resultado = await enviarNotificaciones();

    expect(resultado).toMatchObject({ enviados: 2, fallidos: 0, errores: [] });
    expect(emailService.enviarAvisoDisponibilidad).toHaveBeenCalledTimes(2);
    expect(emailService.enviarAvisoDisponibilidad).toHaveBeenCalledWith('ana@mail.com', {
      titulo: DUNE,
      plataformas: ['Netflix', 'Prime Video'],
      enlace: 'https://streamly.app/titulos/pelicula/42',
    });
    expect(notificacionRepository.marcarEnviadas).toHaveBeenCalledWith([1, 2], expect.any(String));
    expect(notificacionRepository.marcarEnviadas).toHaveBeenCalledWith([3], expect.any(String));
  });

  it('descarta el aviso si el usuario quitó el título o ya no tiene cuenta', async () => {
    notificacionRepository.listarPorEnviar.mockResolvedValue([
      aviso(1),
      aviso(2, { usuarioId: LUIS }),
    ]);
    watchlistRepository.tieneAvisoActivo.mockImplementation(async (id) => id !== ANA);
    authRepository.obtenerEmail.mockResolvedValue(null);

    const resultado = await enviarNotificaciones();

    expect(resultado).toMatchObject({ enviados: 0, descartados: 2 });
    expect(notificacionRepository.eliminar).toHaveBeenCalledWith([1]);
    expect(notificacionRepository.eliminar).toHaveBeenCalledWith([2]);
    expect(emailService.enviarAvisoDisponibilidad).not.toHaveBeenCalled();
  });

  it('marca como fallido el aviso que no se pudo mandar y sigue con los demás', async () => {
    notificacionRepository.listarPorEnviar.mockResolvedValue([
      aviso(1, { intentos: 1 }),
      aviso(2, { usuarioId: LUIS }),
    ]);
    emailService.enviarAvisoDisponibilidad.mockRejectedValueOnce(errorDeEnvio());

    const resultado = await enviarNotificaciones();

    expect(resultado).toMatchObject({ enviados: 1, fallidos: 1 });
    expect(resultado.errores).toEqual(['Aviso 1: 550 Mailbox unavailable']);
    expect(notificacionRepository.marcarFallidas).toHaveBeenCalledWith([1], {
      intentos: 2,
      error: '550 Mailbox unavailable',
    });
    expect(emailService.enviarAvisoDisponibilidad).toHaveBeenLastCalledWith(
      'luis@mail.com',
      expect.any(Object),
    );
    expect(notificacionRepository.marcarEnviadas).toHaveBeenCalledWith([2], expect.any(String));
  });

  it('no deja en el log el mail del destinatario que devuelve el servidor', async () => {
    notificacionRepository.listarPorEnviar.mockResolvedValue([aviso(1)]);
    emailService.enviarAvisoDisponibilidad.mockRejectedValueOnce(
      new ExternalServiceError('el servicio de mails', new Error('550 5.1.1 <ana@mail.com>')),
    );

    await enviarNotificaciones();

    const registro = JSON.stringify(console.warn.mock.calls);
    expect(registro).toContain('550 5.1.1 <[mail]>');
    expect(registro).not.toContain('ana@mail.com');
  });

  it('manda cada lote en su propio mail aunque se hayan generado avisos nuevos del título', async () => {
    const creadaDespues = '2026-10-27T09:00:00.000000+00:00';
    notificacionRepository.listarPorEnviar.mockResolvedValue([
      aviso(1, { plataforma: 'Netflix', intentos: 1 }),
      aviso(5, { plataforma: 'Prime Video', creadaEn: creadaDespues }),
    ]);

    const resultado = await enviarNotificaciones();

    expect(resultado).toMatchObject({ enviados: 2, fallidos: 0 });
    expect(emailService.enviarAvisoDisponibilidad).toHaveBeenNthCalledWith(1, 'ana@mail.com', {
      titulo: DUNE,
      plataformas: ['Netflix'],
      enlace: 'https://streamly.app/titulos/pelicula/42',
    });
    expect(emailService.enviarAvisoDisponibilidad).toHaveBeenNthCalledWith(
      2,
      'ana@mail.com',
      expect.objectContaining({ plataformas: ['Prime Video'] }),
    );
    expect(notificacionRepository.marcarEnviadas).toHaveBeenCalledWith([1], expect.any(String));
    expect(notificacionRepository.marcarEnviadas).toHaveBeenCalledWith([5], expect.any(String));
  });

  it('frena sin contar intentos si el servidor de mail llegó a su límite de envíos', async () => {
    notificacionRepository.listarPorEnviar.mockResolvedValue([
      aviso(1),
      aviso(2, { usuarioId: LUIS }),
    ]);
    emailService.enviarAvisoDisponibilidad.mockRejectedValueOnce(
      new RateLimitError(new Error('550 5.4.5 Daily user sending limit exceeded')),
    );

    const resultado = await enviarNotificaciones();

    expect(resultado).toMatchObject({ enviados: 0, fallidos: 0, pendientes: 2 });
    expect(resultado.errores).toEqual([
      'Límite de envíos del servidor de mail: quedan 2 mails pendientes.',
    ]);
    expect(emailService.enviarAvisoDisponibilidad).toHaveBeenCalledTimes(1);
    expect(notificacionRepository.marcarFallidas).not.toHaveBeenCalled();
  });

  it('deja pendientes los avisos que superan el tope de envíos por ejecución', async () => {
    const otro = { ...DUNE, id: 18, tmdbId: 43 };
    notificacionRepository.listarPorEnviar.mockResolvedValue([
      aviso(1),
      aviso(2, { usuarioId: LUIS }),
      aviso(3, { titulo: otro }),
      aviso(4, { usuarioId: LUIS, titulo: otro }),
    ]);

    const resultado = await enviarNotificaciones();

    expect(resultado).toMatchObject({ enviados: 3, pendientes: 1 });
    expect(resultado.errores).toEqual(['Tope de envíos por ejecución: quedan 1 mails pendientes.']);
    expect(emailService.enviarAvisoDisponibilidad).toHaveBeenCalledTimes(3);
    expect(notificacionRepository.marcarEnviadas).not.toHaveBeenCalledWith([4], expect.any(String));
  });

  it('corta la ejecución si falla la base', async () => {
    notificacionRepository.listarPorEnviar.mockResolvedValue([aviso(1)]);
    notificacionRepository.marcarEnviadas.mockRejectedValue(new DatabaseError(new Error('caída')));

    await expect(enviarNotificaciones()).rejects.toBeInstanceOf(DatabaseError);
    expect(notificacionRepository.marcarFallidas).not.toHaveBeenCalled();
  });
});
