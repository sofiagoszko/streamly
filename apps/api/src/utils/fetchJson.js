import { ExternalServiceError } from '../errors/index.js';

function leerRetryAfter(response) {
  const segundos = Number(response.headers?.get?.('Retry-After'));
  return Number.isFinite(segundos) && segundos > 0 ? segundos : undefined;
}

export async function fetchJson(url, { service, headers = {}, timeoutMs }) {
  let response;
  try {
    response = await fetch(url, {
      headers: { Accept: 'application/json', ...headers },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    throw new ExternalServiceError(service, error);
  }

  if (!response.ok) {
    const cause = new Error(`HTTP ${response.status} en ${new URL(url).pathname}`);
    cause.status = response.status;
    cause.retryAfterSeconds = leerRetryAfter(response);
    throw new ExternalServiceError(service, cause);
  }

  try {
    return await response.json();
  } catch (error) {
    throw new ExternalServiceError(service, error);
  }
}
