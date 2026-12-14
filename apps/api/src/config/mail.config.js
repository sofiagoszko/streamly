export const SMTP_CONFIG = Object.freeze({
  TIMEOUT_MS: 10_000,
  PUERTO_SEGURO: 465,
  CODIGOS_LIMITE: Object.freeze([421, 454]),
  PATRON_CUOTA: /\b5\.4\.5\b/,
});
