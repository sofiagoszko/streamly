import { createClient } from '@supabase/supabase-js';
import { env } from './env.config.js';

const serverOptions = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};

/**
 * Cliente con la clave secreta: ignora RLS.
 * Único cliente para acceso a datos y para auth.admin. Compartido por todo el proceso.
 * Como ignora RLS, cada repositorio es responsable de filtrar por usuario.
 */
export const supabaseAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, serverOptions);

const FORWARDED_IP_HEADER = 'Sb-Forwarded-For';

/**
 * Cliente de Auth para operaciones de sesión del usuario
 * (signInWithPassword, refreshSession, recuperación de contraseña).
 * Usa la clave secreta porque Supabase solo acepta la IP del usuario con ella. Devuelve solo
 * `auth`, para que no se pueda usar para consultar tablas sin RLS.
 * Crear uno NUEVO por request: esos métodos guardan la sesión en la instancia,
 * y una instancia compartida podría mezclar sesiones de distintos usuarios.
 * @param {string} [ip] IP del usuario (`req.ip`)
 */
export function createAuthClient(ip) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    ...serverOptions,
    ...(ip && { global: { headers: { [FORWARDED_IP_HEADER]: ip } } }),
  }).auth;
}
