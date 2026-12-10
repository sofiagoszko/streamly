import { TMDB_IMAGE_BASE_URL } from '@buscador/shared/constants';
import { httpUrlSchema } from '@buscador/shared/schemas';

export const tmdbImageUrlSchema = httpUrlSchema.refine((url) =>
  url.startsWith(`${TMDB_IMAGE_BASE_URL}/`),
);
