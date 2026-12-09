import { env } from '../config/env.config.js';
import {
  STREAMING_AVAILABILITY_CONFIG,
  TIPO_OFERTA_POR_TIPO_STREAMING_AVAILABILITY,
  TMDB_PROVIDER_ID_POR_SERVICIO,
} from '../config/streamingAvailability.config.js';
import { DatabaseError } from '../errors/index.js';
import * as streamingAvailabilityIntegration from '../integrations/streamingAvailability.integration.js';
import { claveOferta } from '../models/disponibilidad.model.js';
import * as disponibilidadRepository from '../repositories/disponibilidad.repository.js';
import * as fuenteDatosRepository from '../repositories/fuenteDatos.repository.js';
import * as plataformaRepository from '../repositories/plataforma.repository.js';
import * as sincronizacionRepository from '../repositories/sincronizacion.repository.js';
import * as verificacionDisponibilidadRepository from '../repositories/verificacionDisponibilidad.repository.js';
import * as watchlistRepository from '../repositories/watchlist.repository.js';
import { getUtcDayWindow } from '../utils/date.js';
import { esDeepLinkDePlataforma } from './deepLink.validator.js';

const FUENTE_DATOS = STREAMING_AVAILABILITY_CONFIG.FUENTE_SINCRONIZACION;

function claveCombinacion({ tituloId, region }) {
  return String(tituloId) + ':' + region;
}

function deduplicarCombinaciones(combinaciones) {
  return [...new Map(combinaciones.map((item) => [claveCombinacion(item), item])).values()].sort(
    (a, b) => a.tituloId - b.tituloId || a.region.localeCompare(b.region),
  );
}

function ordenarPorUltimaVerificacion(combinaciones, verificaciones) {
  const fechaPorCombinacion = new Map(
    verificaciones.map(({ tituloId, region, verificadaEn }) => [
      claveCombinacion({ tituloId, region }),
      new Date(verificadaEn).getTime(),
    ]),
  );

  return combinaciones.sort((a, b) => {
    const fechaA = fechaPorCombinacion.get(claveCombinacion(a));
    const fechaB = fechaPorCombinacion.get(claveCombinacion(b));

    if (fechaA === undefined && fechaB !== undefined) {
      return -1;
    }
    if (fechaA !== undefined && fechaB === undefined) {
      return 1;
    }

    return (
      (fechaA ?? 0) - (fechaB ?? 0) || a.tituloId - b.tituloId || a.region.localeCompare(b.region)
    );
  });
}

function mapearOfertas({
  ofertas,
  combinacion,
  plataformasPorProvider,
  fuenteId,
  existentes,
  ahora,
}) {
  const existentesPorClave = new Map(existentes.map((oferta) => [claveOferta(oferta), oferta]));
  const ofertasUnicas = new Map();

  for (const oferta of ofertas) {
    const tmdbProviderId = TMDB_PROVIDER_ID_POR_SERVICIO[oferta.service.id];
    const tipoOferta = TIPO_OFERTA_POR_TIPO_STREAMING_AVAILABILITY[oferta.type];
    const plataforma = plataformasPorProvider.get(tmdbProviderId);

    if (!plataforma || !tipoOferta) {
      continue;
    }
    const deepLink = esDeepLinkDePlataforma(oferta.link, { tmdbProviderId }) ? oferta.link : null;
    const { audios, subtitulos } = streamingAvailabilityIntegration.extraerIdiomas(oferta);

    const clave = claveOferta({ plataformaId: plataforma.id, tipoOferta });
    const repetida = ofertasUnicas.get(clave);
    if (repetida) {
      repetida.audios = [...new Set([...repetida.audios, ...audios])];
      repetida.subtitulos = [...new Set([...repetida.subtitulos, ...subtitulos])];
      continue;
    }

    const existente = existentesPorClave.get(clave);
    ofertasUnicas.set(clave, {
      tituloId: combinacion.tituloId,
      plataformaId: plataforma.id,
      region: combinacion.region,
      tipoOferta,
      deepLink,
      fuenteId,
      detectadaEn: existente?.vigente ? existente.detectadaEn : ahora,
      verificadaEn: ahora,
      vigente: true,
      audios,
      subtitulos,
    });
  }

  return [...ofertasUnicas.values()];
}

function formatearErrores(errores) {
  return errores.length > 0
    ? errores.join('\n').slice(0, STREAMING_AVAILABILITY_CONFIG.MAX_LARGO_ERROR_SINCRONIZACION)
    : null;
}

async function finalizarEjecucion(sincronizacionId, { ahora, errores, avisosGenerados = 0 }) {
  await sincronizacionRepository.finalizar(sincronizacionId, {
    finalizadaEn: ahora.toISOString(),
    avisosGenerados,
    error: formatearErrores(errores),
  });
}

async function procesarCombinacion({
  combinacion,
  plataformasPorProvider,
  fuenteId,
  ahora,
  errores,
}) {
  let ofertasExternas;

  try {
    ofertasExternas = await streamingAvailabilityIntegration.obtenerOfertas({
      tipo: combinacion.tipo,
      tmdbId: combinacion.tmdbId,
      region: combinacion.region,
    });
  } catch (error) {
    const detalle =
      error instanceof Error ? error.message : 'Error desconocido al consultar la disponibilidad';
    errores.push(
      combinacion.tipo + '/' + combinacion.tmdbId + ' (' + combinacion.region + '): ' + detalle,
    );
    console.warn('Falló la sincronización de disponibilidad para un título', {
      tituloId: combinacion.tituloId,
      region: combinacion.region,
      error: detalle,
    });
    return 0;
  }

  const existentes = await disponibilidadRepository.listarPorTituloYRegion(
    combinacion.tituloId,
    combinacion.region,
  );
  const ofertasNuevas = mapearOfertas({
    ofertas: ofertasExternas,
    combinacion,
    plataformasPorProvider,
    fuenteId,
    existentes,
    ahora: ahora.toISOString(),
  });
  const clavesNuevas = new Set(ofertasNuevas.map(claveOferta));
  const ofertasSincronizadas = [
    ...ofertasNuevas,
    ...existentes
      .filter((existente) => !clavesNuevas.has(claveOferta(existente)))
      .map((existente) => ({
        ...existente,
        verificadaEn: ahora.toISOString(),
        vigente: false,
      })),
  ];

  if (ofertasSincronizadas.length > 0) {
    await disponibilidadRepository.guardarOfertas(ofertasSincronizadas);
  }

  return verificacionDisponibilidadRepository.registrar({
    tituloId: combinacion.tituloId,
    region: combinacion.region,
    regionPredeterminada: env.DEFAULT_REGION,
  });
}

export async function sincronizarDisponibilidad({ ahora = new Date() } = {}) {
  const sincronizacion = await sincronizacionRepository.iniciar();
  let procesados = 0;
  let avisosGenerados = 0;
  const errores = [];

  try {
    const watchlist = await watchlistRepository.listarTitulosConAvisosActivos(env.DEFAULT_REGION);
    let combinaciones = deduplicarCombinaciones(watchlist);

    if (combinaciones.length === 0) {
      await finalizarEjecucion(sincronizacion.id, { ahora, errores });
      return {
        sincronizacionId: sincronizacion.id,
        combinacionesProcesadas: procesados,
        combinacionesPendientes: 0,
        avisosGenerados,
        errores,
      };
    }

    if (!env.STREAMING_AVAILABILITY_API_KEY) {
      throw new Error('Falta configurar STREAMING_AVAILABILITY_API_KEY');
    }

    const [plataformas, fuenteId, verificaciones] = await Promise.all([
      plataformaRepository.listarActivas(),
      fuenteDatosRepository.obtenerIdPorNombre(FUENTE_DATOS),
      verificacionDisponibilidadRepository.listarPorTitulos(
        combinaciones.map(({ tituloId }) => tituloId),
      ),
    ]);
    combinaciones = ordenarPorUltimaVerificacion(combinaciones, verificaciones);
    if (!fuenteId) {
      throw new DatabaseError(new Error('No existe la fuente de datos "' + FUENTE_DATOS + '"'));
    }
    const plataformasPorProvider = new Map(
      plataformas.map((plataforma) => [plataforma.tmdbProviderId, plataforma]),
    );

    if (plataformasPorProvider.size === 0) {
      throw new Error('No hay plataformas activas para guardar la disponibilidad');
    }

    const { start: inicio, end: fin } = getUtcDayWindow(sincronizacion.iniciadaEn ?? ahora);
    let siguienteCombinacion = 0;
    let cupoAgotado = false;
    let errorFatal;

    async function procesarSiguienteCombinacion() {
      while (!cupoAgotado && !errorFatal && siguienteCombinacion < combinaciones.length) {
        const combinacion = combinaciones[siguienteCombinacion];
        siguienteCombinacion += 1;

        try {
          const reservado = await sincronizacionRepository.reservarConsultaDisponibilidad(
            sincronizacion.id,
            {
              inicio,
              fin,
              limite: STREAMING_AVAILABILITY_CONFIG.MAX_REQUESTS_PER_DAY,
            },
          );

          if (!reservado) {
            cupoAgotado = true;
            return;
          }

          procesados += 1;
          // Se suma después del await: con varias consultas en paralelo, `+= await` leería
          // el total viejo y perdería avisos.
          const avisos = await procesarCombinacion({
            combinacion,
            plataformasPorProvider,
            fuenteId,
            ahora,
            errores,
          });
          avisosGenerados += avisos;
        } catch (error) {
          errorFatal = error;
          return;
        }
      }
    }

    await Promise.all(
      Array.from(
        {
          length: Math.min(
            STREAMING_AVAILABILITY_CONFIG.MAX_CONCURRENT_REQUESTS,
            combinaciones.length,
          ),
        },
        () => procesarSiguienteCombinacion(),
      ),
    );

    if (errorFatal) {
      throw errorFatal;
    }

    const pendientes = combinaciones.length - procesados;
    if (pendientes > 0) {
      errores.push(
        'Límite diario de ' +
          STREAMING_AVAILABILITY_CONFIG.MAX_REQUESTS_PER_DAY +
          ' consultas: quedan ' +
          pendientes +
          ' combinaciones pendientes.',
      );
    }

    await finalizarEjecucion(sincronizacion.id, { ahora, errores, avisosGenerados });
    return {
      sincronizacionId: sincronizacion.id,
      combinacionesProcesadas: procesados,
      combinacionesPendientes: pendientes,
      avisosGenerados,
      errores,
    };
  } catch (error) {
    const detalle = error instanceof Error ? error.message : 'Error desconocido';
    errores.push(detalle);
    try {
      await finalizarEjecucion(sincronizacion.id, { ahora, errores, avisosGenerados });
    } catch (errorAlRegistrar) {
      console.error('No se pudo registrar el resultado de la sincronización', errorAlRegistrar);
    }
    throw error;
  }
}
