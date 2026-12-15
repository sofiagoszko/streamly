import cron from 'node-cron';
import { JOBS_CONFIG } from '../config/jobs.config.js';
import { describeError } from '../utils/describeError.js';
import { deleteInactiveAccounts } from './deleteInactiveAccounts.job.js';
import { sendNotifications } from './sendNotifications.job.js';
import { syncAvailability } from './syncAvailability.job.js';

const JOBS = Object.freeze({ syncAvailability, sendNotifications, deleteInactiveAccounts });

let tasks;

/** Los logs de GitHub Actions son públicos: el texto de los errores no se imprime. */
export function resumirResultado({ errores, ...totales }) {
  return { ...totales, errores: errores.length };
}

async function ejecutarSincronizacionProgramada() {
  try {
    const resultado = await syncAvailability();
    console.info('Terminó la sincronización diaria de disponibilidad', resumirResultado(resultado));
  } catch (error) {
    console.error('Falló la sincronización diaria de disponibilidad', describeError(error));
  }
}

async function ejecutarEnvioProgramado() {
  try {
    const { errores, ...totales } = await sendNotifications();
    if (totales.enviados + totales.fallidos + totales.descartados + totales.pendientes > 0) {
      console.info('Terminó el envío de avisos de disponibilidad', {
        ...totales,
        errores: errores.length,
      });
    }
  } catch (error) {
    console.error('Falló el envío de avisos de disponibilidad', describeError(error));
  }
}

async function ejecutarLimpiezaProgramada() {
  try {
    const { eliminadas, errores } = await deleteInactiveAccounts();
    if (eliminadas + errores.length > 0) {
      console.info('Terminó la limpieza de cuentas sin activar', {
        eliminadas,
        errores: errores.length,
      });
    }
  } catch (error) {
    console.error('Falló la limpieza de cuentas sin activar', describeError(error));
  }
}

function programar(nombre, expresion, tarea) {
  return cron.schedule(expresion, tarea, {
    name: nombre,
    timezone: JOBS_CONFIG.TIMEZONE,
    noOverlap: true,
    distributed: true,
  });
}

export function registerJobs() {
  tasks ??= [
    programar(
      'syncAvailability',
      JOBS_CONFIG.SYNC_AVAILABILITY_SCHEDULE,
      ejecutarSincronizacionProgramada,
    ),
    programar(
      'sendNotifications',
      JOBS_CONFIG.SEND_NOTIFICATIONS_SCHEDULE,
      ejecutarEnvioProgramado,
    ),
    programar(
      'deleteInactiveAccounts',
      JOBS_CONFIG.DELETE_INACTIVE_ACCOUNTS_SCHEDULE,
      ejecutarLimpiezaProgramada,
    ),
  ];

  return tasks;
}

export async function runJob(nombre) {
  if (!Object.hasOwn(JOBS, nombre)) {
    throw new Error('Job desconocido: ' + nombre);
  }

  return JOBS[nombre]();
}
