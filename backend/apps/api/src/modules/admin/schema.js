import { z } from 'zod';
import { parseJst } from '../../lib/time.js';

const jstDate = z
  .string()
  .max(20)
  .refine((value) => parseJst(value) !== null, { message: 'Invalid date (YYYY-MM-DD or YYYY-MM-DDTHH:mm)' });

export const logQuery = z.object({
  type: z.string().max(64).optional(),
  from: jstDate.optional(),
  to: jstDate.optional(),
  before_id: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(200),
});

export const publishSchema = z
  .object({
    page: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9][a-z0-9/_-]{0,99}$/)
      .optional(),
    published: z.boolean().optional(),
    siteWidePublished: z.boolean().optional(),
  })
  .strict()
  .refine((value) => (value.page === undefined) === (value.published === undefined), {
    message: 'page and published must be given together',
  })
  .refine((value) => value.page !== undefined || value.siteWidePublished !== undefined, {
    message: 'Nothing to change',
  });