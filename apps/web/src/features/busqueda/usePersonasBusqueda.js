import { useCallback } from 'react';
import { personaBusquedaSchema } from '@buscador/shared/schemas';
import { DEBOUNCE_BUSQUEDA_PERSONAS_MS } from './busqueda.constants.js';
import { buscarPersonasBusqueda } from './busqueda.api.js';
import { useRemoteData } from '../../hooks/useRemoteData.js';

const MENSAJE_ERROR = 'No se pudieron buscar personas. Probá de nuevo.';

export function usePersonasBusqueda({ consulta, seleccionada }) {
  const validacion = personaBusquedaSchema.safeParse({ q: consulta });
  const q = validacion.success ? validacion.data.q : '';
  const solicitar = useCallback(
    async ({ signal }) => {
      const personas = await buscarPersonasBusqueda({ q, signal });
      if (!Array.isArray(personas)) {
        throw new Error('Respuesta de personas inválida');
      }
      return personas;
    },
    [q],
  );
  const respuesta = useRemoteData({
    clave: q,
    habilitado: validacion.success && !seleccionada,
    solicitar,
    esperaMs: DEBOUNCE_BUSQUEDA_PERSONAS_MS,
    mensajeError: MENSAJE_ERROR,
  });

  return {
    personas: Array.isArray(respuesta.datos) && !seleccionada ? respuesta.datos : [],
    isLoading: respuesta.isLoading,
    error: respuesta.error,
    reintentar: respuesta.reintentar,
  };
}
