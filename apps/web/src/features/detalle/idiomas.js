import { LOCALE } from '../../config/app.config.js';
import { pluralizar } from '../../utils/pluralizar.js';

const nombresIdioma = new Intl.DisplayNames([LOCALE], { type: 'language', fallback: 'code' });

function idiomaDeEtiqueta(etiqueta) {
  try {
    return new Intl.Locale(etiqueta).language;
  } catch {
    return null;
  }
}

const IDIOMA_DE_LA_APP = idiomaDeEtiqueta(LOCALE);

export function obtenerIdiomaPreferido(etiquetas = globalThis.navigator?.languages ?? []) {
  return etiquetas.map(idiomaDeEtiqueta).find(Boolean) ?? IDIOMA_DE_LA_APP;
}

function traducirIdioma(codigo) {
  try {
    return nombresIdioma.of(codigo) ?? codigo;
  } catch {
    return codigo;
  }
}

export function nombreIdioma(codigo) {
  const nombre = traducirIdioma(codigo);
  return nombre.charAt(0).toLocaleUpperCase(LOCALE) + nombre.slice(1);
}

export function formatearCantidadIdiomas(cantidad) {
  return pluralizar(cantidad, 'idioma', 'idiomas');
}

export function ordenarIdiomas(codigos, preferido) {
  return codigos
    .map((codigo) => ({ codigo, nombre: nombreIdioma(codigo), esPreferido: codigo === preferido }))
    .sort(
      (a, b) =>
        Number(b.esPreferido) - Number(a.esPreferido) || a.nombre.localeCompare(b.nombre, LOCALE),
    );
}

export function unirIdiomasPorPlataforma(ofertas) {
  const porPlataforma = new Map();

  for (const { plataformas } of ofertas) {
    for (const { plataforma, esPropia } of plataformas) {
      const actual = porPlataforma.get(plataforma.id) ?? {
        plataforma,
        esPropia,
        consultado: false,
        audios: new Set(),
        subtitulos: new Set(),
      };
      actual.consultado ||= plataforma.audios !== null && plataforma.subtitulos !== null;
      (plataforma.audios ?? []).forEach((codigo) => actual.audios.add(codigo));
      (plataforma.subtitulos ?? []).forEach((codigo) => actual.subtitulos.add(codigo));
      porPlataforma.set(plataforma.id, actual);
    }
  }

  return [...porPlataforma.values()]
    .map(({ plataforma, esPropia, consultado, audios, subtitulos }) => ({
      plataforma,
      esPropia,
      consultado,
      audios: [...audios],
      subtitulos: [...subtitulos],
    }))
    .sort((a, b) => Number(b.esPropia) - Number(a.esPropia));
}
