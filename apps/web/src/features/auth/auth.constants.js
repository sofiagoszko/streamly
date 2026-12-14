export const RUTAS_API_AUTH = Object.freeze({
  SESION: '/auth/session',
  REGISTRO: '/auth/sign-up',
  ABRIR_ENLACE_ACTIVACION: '/auth/account-activation/verify',
  ACTIVAR_CUENTA: '/auth/account-activation',
  INICIO_SESION: '/auth/sign-in',
  CIERRE_SESION: '/auth/sign-out',
  RECUPERAR_PASSWORD: '/auth/password-recovery',
  ABRIR_ENLACE_RECUPERACION: '/auth/password-reset/verify',
  RESTABLECER_PASSWORD: '/auth/password-reset',
  CAMBIAR_PASSWORD: '/auth/password-change',
  CAMBIAR_MAIL: '/auth/email-change',
  CONFIRMAR_MAIL: '/auth/email-change/confirm',
  CUENTA: '/auth/account',
});

export const BENEFICIOS_CUENTA = Object.freeze([
  'Búsqueda ilimitada y disponibilidad por región',
  'Filtro por tus plataformas propias',
  'Redireccionamiento directo a la plataforma',
]);

export const POSTERS_FONDO_CELULAR = 12;

export const TONOS_FONDO = Object.freeze([
  'from-primary/45',
  'from-accent/30',
  'from-link/25',
  'from-chip',
  'from-border-strong/70',
]);
