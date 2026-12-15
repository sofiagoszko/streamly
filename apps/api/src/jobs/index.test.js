import { beforeEach, describe, expect, it, vi } from 'vitest';

const cronMock = vi.hoisted(() => ({ schedule: vi.fn() }));
const syncAvailabilityMock = vi.hoisted(() => vi.fn());
const sendNotificationsMock = vi.hoisted(() => vi.fn());
const deleteInactiveAccountsMock = vi.hoisted(() => vi.fn());

vi.mock('node-cron', () => ({ default: cronMock }));
vi.mock('./deleteInactiveAccounts.job.js', () => ({
  deleteInactiveAccounts: deleteInactiveAccountsMock,
}));
vi.mock('./syncAvailability.job.js', () => ({ syncAvailability: syncAvailabilityMock }));
vi.mock('./sendNotifications.job.js', () => ({ sendNotifications: sendNotificationsMock }));

import cron from 'node-cron';
import { JOBS_CONFIG } from '../config/jobs.config.js';
import { registerJobs, resumirResultado, runJob } from './index.js';

const OPCIONES = {
  timezone: 'America/Argentina/Buenos_Aires',
  noOverlap: true,
  distributed: true,
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe('jobs/index', () => {
  it('registra la sincronización, el envío de avisos y la limpieza de cuentas una sola vez', () => {
    cron.schedule.mockImplementation((expresion, tarea, { name }) => ({ name }));

    const tasks = registerJobs();

    expect(registerJobs()).toBe(tasks);
    expect(cron.schedule).toHaveBeenCalledTimes(3);
    expect(cron.schedule).toHaveBeenCalledWith(
      JOBS_CONFIG.DELETE_INACTIVE_ACCOUNTS_SCHEDULE,
      expect.any(Function),
      { name: 'deleteInactiveAccounts', ...OPCIONES },
    );
    expect(cron.schedule).toHaveBeenCalledWith(
      JOBS_CONFIG.SYNC_AVAILABILITY_SCHEDULE,
      expect.any(Function),
      { name: 'syncAvailability', ...OPCIONES },
    );
    expect(cron.schedule).toHaveBeenCalledWith(
      JOBS_CONFIG.SEND_NOTIFICATIONS_SCHEDULE,
      expect.any(Function),
      { name: 'sendNotifications', ...OPCIONES },
    );
  });

  it('ejecuta el job solicitado manualmente', async () => {
    syncAvailabilityMock.mockResolvedValue({ sincronizacionId: 1, errores: [] });
    sendNotificationsMock.mockResolvedValue({ enviados: 2, errores: [] });

    await expect(runJob('syncAvailability')).resolves.toEqual({
      sincronizacionId: 1,
      errores: [],
    });
    await expect(runJob('sendNotifications')).resolves.toEqual({ enviados: 2, errores: [] });
    expect(syncAvailabilityMock).toHaveBeenCalledOnce();
    expect(sendNotificationsMock).toHaveBeenCalledOnce();
  });

  it('ejecuta manualmente la limpieza de cuentas sin activar', async () => {
    deleteInactiveAccountsMock.mockResolvedValue({ eliminadas: 1, errores: [] });

    await expect(runJob('deleteInactiveAccounts')).resolves.toEqual({
      eliminadas: 1,
      errores: [],
    });
  });

  it('resume el resultado sin el texto de los errores', () => {
    expect(
      resumirResultado({ enviados: 1, fallidos: 1, errores: ['Aviso 1: 550 <ana@mail.com>'] }),
    ).toEqual({ enviados: 1, fallidos: 1, errores: 1 });
  });

  it('rechaza nombres de job desconocidos', async () => {
    await expect(runJob('otro')).rejects.toThrow('Job desconocido: otro');
    await expect(runJob('toString')).rejects.toThrow('Job desconocido: toString');
    expect(syncAvailabilityMock).not.toHaveBeenCalled();
  });
});
