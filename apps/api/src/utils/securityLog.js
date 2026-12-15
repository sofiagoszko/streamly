export const SECURITY_EVENT = Object.freeze({
  SIGN_IN_FAILED: 'SIGN_IN_FAILED',
  PASSWORD_CHANGED: 'PASSWORD_CHANGED',
  PASSWORD_SET_BY_LINK: 'PASSWORD_SET_BY_LINK',
  EMAIL_CHANGE_REQUESTED: 'EMAIL_CHANGE_REQUESTED',
  EMAIL_CHANGED: 'EMAIL_CHANGED',
  ACCOUNT_DELETED: 'ACCOUNT_DELETED',
});

/** Registra un evento de seguridad en una línea JSON, sin mails, IPs ni tokens. */
export function logSecurityEvent(event, req, userId = req.user?.id) {
  console.warn(
    JSON.stringify({
      type: 'security',
      event,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      userId,
      requestId: req.get('x-vercel-id'),
    }),
  );
}
