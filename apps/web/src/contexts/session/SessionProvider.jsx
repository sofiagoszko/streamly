import { useCallback, useEffect, useMemo, useState } from 'react';
import { RUTAS_API_AUTH } from '../../features/auth/auth.constants.js';
import { request } from '../../services/api.service.js';
import { SessionContext } from './SessionContext.js';

async function fetchCurrentUser() {
  const data = await request(RUTAS_API_AUTH.SESION).catch(() => null);
  return data?.user ?? null;
}

/**
 * Mantiene el usuario autenticado. Los tokens viven en cookies httpOnly:
 * el front solo pregunta a la API quién es el usuario actual.
 * signIn lanza ApiError si la API rechaza los datos.
 */
export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentUser().then((currentUser) => {
      if (!cancelled) {
        setUser(currentUser);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    const data = await request(RUTAS_API_AUTH.INICIO_SESION, {
      method: 'POST',
      body: { email, password },
    });
    setUser(data.user);
    return data.user;
  }, []);

  const signOut = useCallback(async () => {
    await request(RUTAS_API_AUTH.CIERRE_SESION, { method: 'POST' }).catch(() => null);
    setUser(null);
  }, []);

  const reloadSession = useCallback(async () => {
    setUser(await fetchCurrentUser());
  }, []);

  const value = useMemo(
    () => ({ user, loading, signIn, signOut, reloadSession }),
    [user, loading, signIn, signOut, reloadSession],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
