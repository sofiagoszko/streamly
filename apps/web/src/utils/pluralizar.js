import { LOCALE } from '../config/app.config.js';

const reglasPlural = new Intl.PluralRules(LOCALE);

export function pluralizar(cantidad, singular, plural) {
  return `${cantidad} ${reglasPlural.select(cantidad) === 'one' ? singular : plural}`;
}
