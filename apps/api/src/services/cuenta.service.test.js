import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as authRepository from '../repositories/auth.repository.js';
import * as emailService from './email.service.js';
import { ANTIGUEDAD_CUENTA_SIN_ACTIVAR_MS } from '../config/cuenta.config.js';
import { ExternalServiceError, RateLimitError } from '../errors/index.js';
import * as cuentaService from './cuenta.service.js';

vi.mock('../repositories/auth.repository.js');
vi.mock('../repositories/intentoLogin.repository.js');
vi.mock('./email.service.js');
vi.mock('../config/cuenta.config.js', async (importOriginal) => ({
  ...(await importOriginal()),
  MAX_MAILS_REGISTRO_POR_DIA: 2,
}));

beforeEach(() => {
  vi.resetAllMocks();
});

describe('registrarUsuario', () => {
  it('deja de mandar mails cuando se agota el cupo diario de registro', async () => {
    authRepository.generarEnlace.mockResolvedValue('token');

    await cuentaService.registrarUsuario({ email: 'uno@mail.com' });
    await cuentaService.registrarUsuario({ email: 'dos@mail.com' });
    const tercero = cuentaService.registrarUsuario({ email: 'tres@mail.com' });

    await expect(tercero).rejects.toBeInstanceOf(RateLimitError);
    expect(authRepository.generarEnlace).toHaveBeenCalledTimes(2);
    expect(emailService.enviarActivacionCuenta).toHaveBeenCalledTimes(2);
  });
});

describe('eliminarCuentasSinActivar', () => {
  const AHORA = new Date('2026-12-14T12:00:00Z');

  it('borra las cuentas sin activar más viejas que el corte', async () => {
    authRepository.listarUsuariosSinActivar.mockResolvedValue(['u1', 'u2']);

    await expect(cuentaService.eliminarCuentasSinActivar(AHORA)).resolves.toEqual({
      eliminadas: 2,
      errores: [],
    });
    expect(authRepository.listarUsuariosSinActivar).toHaveBeenCalledWith(
      new Date(AHORA.getTime() - ANTIGUEDAD_CUENTA_SIN_ACTIVAR_MS),
    );
    expect(authRepository.eliminarUsuario).toHaveBeenCalledWith('u1');
    expect(authRepository.eliminarUsuario).toHaveBeenCalledWith('u2');
  });

  it('sigue con las demás si falla el borrado de una', async () => {
    authRepository.listarUsuariosSinActivar.mockResolvedValue(['u1', 'u2']);
    authRepository.eliminarUsuario
      .mockRejectedValueOnce(
        new ExternalServiceError('el servicio de autenticación', new Error('caído')),
      )
      .mockResolvedValueOnce();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const resultado = await cuentaService.eliminarCuentasSinActivar(AHORA);

    expect(resultado.eliminadas).toBe(1);
    expect(resultado.errores).toHaveLength(1);
    expect(resultado.errores[0]).toMatch(/^Cuenta u1:/);
    expect(authRepository.eliminarUsuario).toHaveBeenCalledWith('u2');
  });
});
