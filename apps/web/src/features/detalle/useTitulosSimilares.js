import { useCallback } from 'react';
import { useRemoteData } from '../../hooks/useRemoteData.js';
import { listarTitulosSimilares } from './detalle.api.js';

const MENSAJE_ERROR = 'No se pudieron cargar los títulos similares.';

function normalizarSimilares(data) {
  return Array.isArray(data)
    ? data.map((titulo) => ({
        ...titulo,
        plataformas: Array.isArray(titulo?.plataformas) ? titulo.plataformas : [],
      }))
    : [];
}

export function useTitulosSimilares({ tipo, tmdbId, region, regionLoading = false }) {
  const tieneParametros = Boolean(tipo && tmdbId);
  const regionResuelta = Boolean(region) && !regionLoading;
  const solicitar = useCallback(
    ({ signal }) =>
      listarTitulosSimilares({ tipo, tmdbId, region, signal }).then(normalizarSimilares),
    [tipo, tmdbId, region],
  );
  const { datos, isLoading, error, reintentar } = useRemoteData({
    clave: tieneParametros ? `${tipo}/${tmdbId}/${region ?? ''}` : null,
    habilitado: tieneParametros && regionResuelta,
    solicitar,
    mensajeError: MENSAJE_ERROR,
  });

  return {
    similares: datos ?? [],
    isLoading: tieneParametros && (!regionResuelta || isLoading),
    error: error || null,
    reintentar,
  };
}
