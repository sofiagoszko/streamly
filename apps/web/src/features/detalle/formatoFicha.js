import { TIPO_TITULO } from '@buscador/shared/constants';
import { LOCALE } from '../../config/app.config.js';
import { pluralizar } from '../../utils/pluralizar.js';

const MINUTOS_POR_HORA = 60;
const nombresPais = new Intl.DisplayNames([LOCALE], { type: 'region', fallback: 'code' });
const listaConjuncion = new Intl.ListFormat(LOCALE, { type: 'conjunction' });

export function nombrePais(codigo) {
  try {
    return nombresPais.of(codigo) ?? codigo;
  } catch {
    return codigo;
  }
}

export function formatearDuracion(minutos, tipo) {
  if (!Number.isInteger(minutos) || minutos <= 0) {
    return null;
  }
  const horas = Math.floor(minutos / MINUTOS_POR_HORA);
  const resto = minutos % MINUTOS_POR_HORA;
  const partes = [horas > 0 && `${horas} h`, resto > 0 && `${resto} min`].filter(Boolean);
  const duracion = partes.join(' ');
  return tipo === TIPO_TITULO.SERIE ? `${duracion} por episodio` : duracion;
}

export function formatearTemporadas({ temporadas, episodios }) {
  return [
    temporadas && pluralizar(temporadas, 'temporada', 'temporadas'),
    episodios && pluralizar(episodios, 'episodio', 'episodios'),
  ].filter(Boolean);
}

export function unirNombres(nombres) {
  return nombres.length > 0 ? listaConjuncion.format(nombres) : null;
}
