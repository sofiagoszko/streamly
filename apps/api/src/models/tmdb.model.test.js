import { describe, it, expect } from 'vitest';
import { tmdbImageUrlSchema } from './tmdb.model.js';

describe('tmdbImageUrlSchema', () => {
  it('acepta una imagen de TMDB', () => {
    expect(tmdbImageUrlSchema.safeParse('https://image.tmdb.org/t/p/w500/dune.jpg').success).toBe(
      true,
    );
  });

  it.each([
    'javascript:alert(1)',
    'data:image/png;base64,AAAA',
    'https://otro.sitio/t/p/w500/dune.jpg',
    'https://image.tmdb.org/t/pevil/dune.jpg',
    'http://image.tmdb.org.evil.com/t/p/w500/dune.jpg',
  ])('rechaza %s', (url) => {
    expect(tmdbImageUrlSchema.safeParse(url).success).toBe(false);
  });
});
