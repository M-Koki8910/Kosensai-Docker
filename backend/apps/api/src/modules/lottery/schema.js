import { z } from 'zod';

export const eventJoinSchema = z
  .object({
    event_id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  })
  .strict();

export const limitSchema = z.coerce.number().int().min(1).max(500).default(100);