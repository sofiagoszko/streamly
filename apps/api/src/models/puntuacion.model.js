import { z } from 'zod';
import { FUENTE_PUNTUACION } from '@buscador/shared/constants';

const ESCALA_IMDB = 10;
const ESCALA_ROTTEN_TOMATOES = 100;

const puntuacionExternaSchema = z.discriminatedUnion('fuente', [
  z.object({
    fuente: z.literal(FUENTE_PUNTUACION.IMDB),
    valor: z.number().min(0).max(ESCALA_IMDB),
  }),
  z.object({
    fuente: z.literal(FUENTE_PUNTUACION.ROTTEN_TOMATOES),
    valor: z.number().min(0).max(ESCALA_ROTTEN_TOMATOES),
  }),
]);

export const puntuacionesExternasSchema = z.array(puntuacionExternaSchema);
