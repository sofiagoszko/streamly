import { CODIGO_IDIOMA_PATTERN } from '@buscador/shared/constants';

const CODIGOS_SIN_IDIOMA = new Set(['und', 'zxx', 'mul', 'mis']);
const nombresIdioma = new Intl.DisplayNames(['es'], { type: 'language', fallback: 'none' });

function esIdiomaConocido(codigo) {
  try {
    const nombre = nombresIdioma.of(codigo);
    return Boolean(nombre) && nombre.toLowerCase() !== codigo;
  } catch {
    return false;
  }
}

export function normalizeLanguageCode(raw) {
  if (typeof raw !== 'string') {
    return null;
  }
  const base = raw.trim().split(/[-_]/)[0].toLowerCase();
  if (!CODIGO_IDIOMA_PATTERN.test(base) || CODIGOS_SIN_IDIOMA.has(base)) {
    return null;
  }

  const [codigo] = Intl.getCanonicalLocales(base);
  return CODIGO_IDIOMA_PATTERN.test(codigo) && esIdiomaConocido(codigo) ? codigo : null;
}

export function uniqueLanguageCodes(values) {
  return [...new Set(values.map(normalizeLanguageCode).filter(Boolean))];
}
