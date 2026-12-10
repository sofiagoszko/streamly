import { Navigate, useLocation } from 'react-router';
import { useSession } from '../../contexts/session/SessionContext.js';
import { RUTAS } from '../../app/rutas.js';

export function RedireccionInicio() {
  const { user, loading } = useSession();
  const { search } = useLocation();

  if (search) {
    return <Navigate to={{ pathname: RUTAS.BUSQUEDA, search }} replace />;
  }
  if (loading) {
    return null;
  }
  return <Navigate to={user ? RUTAS.BUSQUEDA : RUTAS.INICIAR_SESION} replace />;
}
