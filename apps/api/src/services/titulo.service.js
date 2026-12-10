import {
  CANTIDAD_POSTERS_DESTACADOS,
  CODIGOS_REGION_SOPORTADOS,
  TIPOS_TITULO,
} from '@buscador/shared/constants';
import { env } from '../config/env.config.js';
import { ExternalServiceError } from '../errors/index.js';
import * as tmdbIntegration from '../integrations/tmdb.integration.js';
import * as plataformaRepository from '../repositories/plataforma.repository.js';
import {
  comparacionDisponibilidadSchema,
  disponibilidadSchema,
} from '../models/disponibilidad.model.js';
import {
  fichaTituloSchema,
  recomendacionesSchema,
  tendenciasSchema,
  titulosSimilaresSchema,
  tituloSchema,
} from '../models/titulo.model.js';
import { validateExternalResponse } from '../utils/validateExternalResponse.js';
import * as deepLinkService from './deepLink.service.js';
import * as plataformaService from './plataforma.service.js';
import * as usuarioPlataformaService from './usuarioPlataforma.service.js';

export async function obtenerDetalleTitulo({ tipo, tmdbId }) {
  const respuesta = await tmdbIntegration.obtenerDetalle(tipo, tmdbId);
  return validateExternalResponse(tituloSchema, respuesta);
}

export async function obtenerFichaTitulo({ tipo, tmdbId }) {
  const respuesta = await tmdbIntegration.obtenerFicha(tipo, tmdbId);
  return validateExternalResponse(fichaTituloSchema, respuesta);
}

export async function listarTitulosSimilares({ tipo, tmdbId, region = env.DEFAULT_REGION }) {
  const [recomendaciones, plataformasActivas] = await Promise.all([
    tmdbIntegration.listarRecomendaciones({ tipo, tmdbId }),
    plataformaRepository.listarActivas(),
  ]);
  const titulos = validateExternalResponse(recomendacionesSchema, recomendaciones);
  const disponibilidades = await usuarioPlataformaService.obtenerPlataformasDelUsuarioPorTitulo({
    titulos,
    region: String(region).toUpperCase(),
    plataformas: plataformasActivas,
  });

  return validateExternalResponse(
    titulosSimilaresSchema,
    titulos.map((titulo, indice) => ({
      ...titulo,
      plataformas: disponibilidades[indice].plataformas,
    })),
  );
}

function intercalar(listas) {
  const largoMaximo = Math.max(0, ...listas.map((lista) => lista.length));
  return Array.from({ length: largoMaximo }, (_, indice) => listas.map((lista) => lista[indice]))
    .flat()
    .filter(Boolean);
}

export async function listarPostersDestacados() {
  const resultados = await Promise.allSettled(
    TIPOS_TITULO.map(async (tipo) =>
      validateExternalResponse(tendenciasSchema, await tmdbIntegration.listarTendencias({ tipo })),
    ),
  );

  const fallidos = resultados.filter(({ status }) => status === 'rejected');
  if (fallidos.length === resultados.length) {
    throw fallidos[0].reason;
  }
  fallidos.forEach(({ reason }) => console.error(reason));

  const tendenciasPorTipo = resultados
    .filter(({ status }) => status === 'fulfilled')
    .map(({ value }) => value);
  const posters = new Map(
    intercalar(tendenciasPorTipo).map((poster) => [poster.posterUrlGrande, poster]),
  );

  return [...posters.values()].slice(0, CANTIDAD_POSTERS_DESTACADOS);
}

function obtenerDatosDisponibilidad({ tipo, tmdbId }) {
  return Promise.all([
    tmdbIntegration.obtenerOfertas({ tipo, tmdbId }),
    plataformaRepository.listarActivas(),
  ]);
}

async function armarDisponibilidad({
  tipo,
  tmdbId,
  region,
  ofertasPorRegion,
  plataformasActivas,
  completarDeepLinks,
}) {
  const ofertasDeRegion = ofertasPorRegion[region] ?? { enlaceTmdb: null, ofertas: [] };
  const ofertas = await completarDeepLinks({
    tipo,
    tmdbId,
    region,
    ofertas: plataformaService.agruparPlataformasPorTipoOferta(
      ofertasDeRegion.ofertas,
      plataformasActivas,
    ),
  });

  return validateExternalResponse(disponibilidadSchema, {
    region,
    ofertas,
    enlaceTmdb: ofertasDeRegion.enlaceTmdb,
  });
}

export async function obtenerDisponibilidad({ tipo, tmdbId, region = env.DEFAULT_REGION }) {
  const codigoRegion = String(region).toUpperCase();
  const [ofertasPorRegion, plataformasActivas] = await obtenerDatosDisponibilidad({
    tipo,
    tmdbId,
  });

  return armarDisponibilidad({
    tipo,
    tmdbId,
    region: codigoRegion,
    ofertasPorRegion,
    plataformasActivas,
    completarDeepLinks: CODIGOS_REGION_SOPORTADOS.includes(codigoRegion)
      ? deepLinkService.agregarDeepLinks
      : deepLinkService.agregarDeepLinksGuardados,
  });
}

export async function compararDisponibilidad({ tipo, tmdbId, regiones }) {
  const [ofertasPorRegion, plataformasActivas] = await obtenerDatosDisponibilidad({
    tipo,
    tmdbId,
  });

  const resultados = await Promise.allSettled(
    regiones.map((region) =>
      armarDisponibilidad({
        tipo,
        tmdbId,
        region,
        ofertasPorRegion,
        plataformasActivas,
        completarDeepLinks: deepLinkService.agregarDeepLinksGuardados,
      }),
    ),
  );

  const regionesConfirmadas = [];
  const regionesFallidas = [];

  resultados.forEach((resultado, indice) => {
    if (resultado.status === 'fulfilled') {
      regionesConfirmadas.push(resultado.value);
    } else {
      regionesFallidas.push(regiones[indice]);
    }
  });

  if (regionesConfirmadas.length === 0) {
    throw new ExternalServiceError(
      'TMDB',
      new Error('No se pudo consultar la disponibilidad en las regiones solicitadas'),
    );
  }

  return validateExternalResponse(comparacionDisponibilidadSchema, {
    regiones: regionesConfirmadas,
    regionesFallidas,
  });
}
