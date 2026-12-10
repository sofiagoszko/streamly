import { z } from 'zod';

export const mdblistResponseSchema = z.object({
  ratings: z.array(z.unknown()),
});
