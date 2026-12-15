import { setTimeout as esperar } from 'node:timers/promises';
import { RUTAS_ENLACE_MAIL } from '@buscador/shared/constants';
import { env } from '../config/env.config.js';
import { SMTP_CONFIG } from '../config/mail.config.js';
import { NOTIFICACIONES_CONFIG } from '../config/notificaciones.config.js';
import { ExternalServiceError, RateLimitError } from '../errors/index.js';
import * as authRepository from '../repositories/auth.repository.js';
import * as notificacionRepository from '../repositories/notificacion.repository.js';
import * as watchlistRepository from '../repositories/watchlist.repository.js';
import { describeError } from '../utils/describeError.js';
import * as emailService from './email.service.js';

const LARGO_MAXIMO_ERROR = 1000;

// La sincronización deja un aviso por plataforma; el usuario recibe un solo mail por título
// con todas las plataformas donde llegó. Los avisos de un mismo cambio de disponibilidad se
// crean en una sola sentencia y comparten creada_en: eso identifica el lote. Agrupar por lote
// hace que las filas de un mail no cambien entre reintentos aunque se generen avisos nuevos.
function agruparPorMail(notificaciones) {
  const grupos = new Map();

  for (const notificacion of notificaciones) {
    const lote = new Date(notificacion.creadaEn).getTime();
    const clave = `${notificacion.usuarioId}/${notificacion.titulo.id}/${notificacion.region}/${lote}`;
    const grupo = grupos.get(clave) ?? {
      clave,
      usuarioId: notificacion.usuarioId,
      titulo: notificacion.titulo,
      ids: [],
      plataformas: new Set(),
      intentos: 0,
    };
    grupo.ids.push(notificacion.id);
    grupo.plataformas.add(notificacion.plataforma.nombre);
    grupo.intentos = Math.max(grupo.intentos, notificacion.intentos);
    grupos.set(clave, grupo);
  }

  return [...grupos.values()].map((grupo) => ({
    ...grupo,
    plataformas: [...grupo.plataformas].sort((a, b) => a.localeCompare(b, 'es')),
  }));
}

function crearEnlaceDetalle({ tipo, tmdbId }) {
  const ruta = RUTAS_ENLACE_MAIL.DETALLE_TITULO.replace(':tipo', encodeURIComponent(tipo)).replace(
    ':tmdbId',
    encodeURIComponent(tmdbId),
  );
  return new URL(ruta, env.FRONTEND_URL).toString();
}

function dejarPendientes(resultado, cantidad, motivo) {
  resultado.pendientes = cantidad;
  resultado.errores.push(`${motivo}: quedan ${cantidad} mails pendientes.`);
}

function detalleError(error) {
  const mensaje = error.cause instanceof Error ? error.cause.message : error.message;
  return mensaje.slice(0, LARGO_MAXIMO_ERROR);
}

export async function enviarNotificaciones() {
  const notificaciones = await notificacionRepository.listarPorEnviar(
    NOTIFICACIONES_CONFIG.MAX_INTENTOS,
  );
  const resultado = { enviados: 0, fallidos: 0, descartados: 0, pendientes: 0, errores: [] };

  if (notificaciones.length === 0) {
    return resultado;
  }

  if (!emailService.estaConfigurado()) {
    throw new Error(SMTP_CONFIG.MENSAJE_SIN_CONFIGURAR);
  }

  const grupos = agruparPorMail(notificaciones);

  for (const [indice, grupo] of grupos.entries()) {
    if (resultado.enviados + resultado.fallidos >= NOTIFICACIONES_CONFIG.MAX_ENVIOS_POR_EJECUCION) {
      dejarPendientes(resultado, grupos.length - indice, 'Tope de envíos por ejecución');
      break;
    }
    if (indice > 0) {
      await esperar(NOTIFICACIONES_CONFIG.ESPERA_ENTRE_ENVIOS_MS);
    }

    // Entre que se generó el aviso y ahora el usuario pudo quitar el título o borrar su cuenta.
    const avisoActivo = await watchlistRepository.tieneAvisoActivo(
      grupo.usuarioId,
      grupo.titulo.id,
    );
    const email = avisoActivo ? await authRepository.obtenerEmail(grupo.usuarioId) : null;

    if (!email) {
      await notificacionRepository.eliminar(grupo.ids);
      resultado.descartados += 1;
      continue;
    }

    try {
      await emailService.enviarAvisoDisponibilidad(email, {
        titulo: grupo.titulo,
        plataformas: grupo.plataformas,
        enlace: crearEnlaceDetalle(grupo.titulo),
      });
    } catch (error) {
      if (error instanceof RateLimitError) {
        dejarPendientes(resultado, grupos.length - indice, 'Límite de envíos del servidor de mail');
        break;
      }
      if (!(error instanceof ExternalServiceError)) {
        throw error;
      }

      const detalle = detalleError(error);
      await notificacionRepository.marcarFallidas(grupo.ids, {
        intentos: grupo.intentos + 1,
        error: detalle,
      });
      resultado.fallidos += 1;
      resultado.errores.push(`Aviso ${grupo.ids.join(', ')}: ${detalle}`);
      console.warn('Falló el envío de un aviso de disponibilidad', {
        notificaciones: grupo.ids,
        error: describeError(error),
      });
      continue;
    }

    await notificacionRepository.marcarEnviadas(grupo.ids, new Date().toISOString());
    resultado.enviados += 1;
  }

  return resultado;
}
