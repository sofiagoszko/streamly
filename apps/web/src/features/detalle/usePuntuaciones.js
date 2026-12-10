import { useCallback } from 'react';
import { useRemoteData } from '../../hooks/useRemoteData.js';
import { obtenerPuntuaciones } from './detalle.api.js';
import { FUENTES_PUNTUACION_EXTERNAS } from './detalle.constants.js';

const MENSAJE_ERROR = 'No se pudieron consultar las puntuaciones.';

function normalizarPuntuaciones(data) {
  const puntuaciones = data?.puntuaciones;
  if (!Array.isArray(puntuaciones)) {
    return [];
  }
  return puntuaciones.filter(
    ({ fuente, valor } = {}) =>
      FUENTES_PUNTUACION_EXTERNAS.includes(fuente) && Number.isFinite(valor),
  );
}

export function usePuntuaciones({ tipo, tmdbId }) {
  const tieneParametros = Boolean(tipo && tmdbId);
  const solicitar = useCallback(
    ({ signal }) => obtenerPuntuaciones({ tipo, tmdbId, signal }).then(normalizarPuntuaciones),
    [tipo, tmdbId],
  );
  const { datos, isLoading } = useRemoteData({
    clave: tieneParametros ? `${tipo}/${tmdbId}` : null,
    habilitado: tieneParametros,
    solicitar,
    mensajeError: MENSAJE_ERROR,
  });

  return { puntuaciones: datos ?? [], isLoading };
}
