import { isIP } from 'node:net';

export function clientIp(headerName) {
  return function usarIpDelHeader(req, _res, next) {
    const valor = req.get(headerName)?.trim();
    if (valor && isIP(valor)) {
      Object.defineProperty(req, 'ip', { value: valor, configurable: true, enumerable: true });
    }
    next();
  };
}
