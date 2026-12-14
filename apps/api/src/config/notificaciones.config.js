export const NOTIFICACIONES_CONFIG = Object.freeze({
  // Después de este número de envíos fallidos el aviso queda como fallido y no se reintenta.
  MAX_INTENTOS: 3,
  ESPERA_ENTRE_ENVIOS_MS: 600,
  MAX_ENVIOS_POR_EJECUCION: 15,
  TAMANO_PAGINA: 1000,
});
