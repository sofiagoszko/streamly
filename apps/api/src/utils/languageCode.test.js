import { describe, expect, it } from 'vitest';
import { normalizeLanguageCode, uniqueLanguageCodes } from './languageCode.js';

describe('normalizeLanguageCode', () => {
  it.each([
    ['spa', 'es'],
    ['spa-ARG', 'es'],
    ['es_419', 'es'],
    ['ENG', 'en'],
    ['por', 'pt'],
    ['yue', 'yue'],
  ])('convierte %s en el código canónico %s', (codigo, esperado) => {
    expect(normalizeLanguageCode(codigo)).toBe(esperado);
  });

  it.each([['und'], ['zxx'], ['mul'], ['mis'], ['xyz'], ['espanol'], [''], [null], [42]])(
    'descarta %s porque no es un idioma conocido',
    (codigo) => {
      expect(normalizeLanguageCode(codigo)).toBeNull();
    },
  );
});

describe('uniqueLanguageCodes', () => {
  it('normaliza, descarta los inválidos y elimina los repetidos conservando el orden', () => {
    expect(uniqueLanguageCodes(['eng', 'spa-ARG', 'spa-ESP', 'und', 'en'])).toEqual(['en', 'es']);
  });
});
