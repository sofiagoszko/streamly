import { useRemoteData } from '../../hooks/useRemoteData.js';
import { listarPostersDestacados } from '../detalle/detalle.api.js';

const CLAVE = 'posters-destacados';

export function usePostersDestacados() {
  const { datos } = useRemoteData({
    clave: CLAVE,
    habilitado: true,
    solicitar: listarPostersDestacados,
    mensajeError: '',
  });
  return datos ?? [];
}
