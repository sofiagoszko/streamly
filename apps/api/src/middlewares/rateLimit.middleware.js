import { isIP } from 'node:net';
import { MAX_IPS_REGISTRADAS } from '../config/rateLimit.config.js';
import { RateLimitError } from '../errors/index.js';

const PREFIJO_IPV4_MAPEADA = '::ffff:';
const GRUPOS_PREFIJO_IPV6 = 4;

function expandirGrupos(texto) {
  return texto
    ? texto.split(':').flatMap((grupo) => (grupo.includes('.') ? ['0', '0'] : [grupo]))
    : [];
}

function claveIp(ip) {
  const ipMapeada = ip.toLowerCase().startsWith(PREFIJO_IPV4_MAPEADA)
    ? ip.slice(PREFIJO_IPV4_MAPEADA.length)
    : null;
  if (isIP(ipMapeada) === 4) {
    return ipMapeada;
  }
  if (isIP(ip) !== 6) {
    return ip;
  }

  const [izquierda, derecha] = ip.split('%')[0].split('::');
  const gruposIzquierda = expandirGrupos(izquierda);
  const gruposDerecha = expandirGrupos(derecha);
  const grupos = [
    ...gruposIzquierda,
    ...Array(8 - gruposIzquierda.length - gruposDerecha.length).fill('0'),
    ...gruposDerecha,
  ];
  return (
    grupos
      .slice(0, GRUPOS_PREFIJO_IPV6)
      .map((grupo) => Number.parseInt(grupo, 16).toString(16))
      .join(':') + '::/64'
  );
}

export function rateLimit({ maxRequests, windowMs }) {
  const solicitudesPorIp = new Map();

  return function limitarSolicitudes(req, res, next) {
    const ahora = Date.now();
    const ip = claveIp(req.ip ?? req.socket.remoteAddress ?? 'desconocida');
    let ventana = solicitudesPorIp.get(ip);

    if (!ventana || ventana.venceEn <= ahora) {
      ventana = { cantidad: 0, venceEn: ahora + windowMs };
      solicitudesPorIp.set(ip, ventana);
    }

    ventana.cantidad += 1;
    res.setHeader('RateLimit-Limit', maxRequests);
    res.setHeader('RateLimit-Remaining', Math.max(0, maxRequests - ventana.cantidad));
    res.setHeader('RateLimit-Reset', Math.ceil(ventana.venceEn / 1000));

    if (ventana.cantidad > maxRequests) {
      res.setHeader('Retry-After', Math.max(1, Math.ceil((ventana.venceEn - ahora) / 1000)));
      return next(new RateLimitError(new Error('Se superó el límite de solicitudes por IP')));
    }

    if (solicitudesPorIp.size > MAX_IPS_REGISTRADAS) {
      for (const [ipRegistrada, ventanaRegistrada] of solicitudesPorIp) {
        if (ventanaRegistrada.venceEn <= ahora) {
          solicitudesPorIp.delete(ipRegistrada);
        }
      }
      for (const ipRegistrada of solicitudesPorIp.keys()) {
        if (solicitudesPorIp.size <= MAX_IPS_REGISTRADAS) {
          break;
        }
        solicitudesPorIp.delete(ipRegistrada);
      }
    }

    return next();
  };
}
