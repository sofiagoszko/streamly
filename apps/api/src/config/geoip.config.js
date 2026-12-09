const ONE_HOUR_MS = 60 * 60 * 1000;

export const GEOIP_CONFIG = Object.freeze({
  BASE_URL: 'https://api.country.is/',
  TIMEOUT_MS: 3000,
  CACHE_TTL_MS: ONE_HOUR_MS,
  CACHE_MAX_ENTRIES: 5000,
});
