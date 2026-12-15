const EMAIL_PATTERN = /[^\s@<>"'(),;:/\\]{1,64}@[^\s@<>"'(),;:/\\]+\.[^\s@<>"'(),;:/\\]+/g;
const EMAIL_PLACEHOLDER = '[mail]';
const MAX_CAUSES = 3;

function redactEmails(value) {
  return typeof value === 'string' ? value.replace(EMAIL_PATTERN, EMAIL_PLACEHOLDER) : value;
}

/** Datos de un error aptos para los logs: sin mails ni las propiedades que agregan las librerías. */
export function describeError(error, remainingCauses = MAX_CAUSES) {
  if (typeof error !== 'object' || error === null) {
    return { message: redactEmails(String(error)) };
  }

  const { name, code, status, message, stack, cause } = error;
  const description = {
    name,
    code,
    status,
    message: redactEmails(message),
    stack: redactEmails(stack),
    cause:
      cause !== undefined && remainingCauses > 0
        ? describeError(cause, remainingCauses - 1)
        : undefined,
  };
  return Object.fromEntries(
    Object.entries(description).filter(([, value]) => value !== undefined && value !== null),
  );
}
