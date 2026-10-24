import { z } from 'zod';

export const STAMP_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;
export const CODE_PATTERN = /^kosen-stamp:([a-z0-9][a-z0-9-]{0,63})$/;

export const scanSchema = z
  .object({
    code: z.string().max(100),
    scan_session_id: z.string().uuid().optional(),
    client_nonce: z.string().uuid().optional(),
    client_at: z.string().datetime({ offset: true }).optional(),
  })
  .strict();

export const stampIdSchema = z.string().regex(STAMP_ID_PATTERN);
export const visitorKeySchema = z.string().regex(/^[0-9a-f]{64}$/);

export const eventFilterSchema = z.object({
  from: z.string().max(20).optional(),
  to: z.string().max(20).optional(),
  stamp_id: stampIdSchema.optional(),
  action: z.enum(['scan', 'acquire', 'open_link', 'survey']).optional(),
  result: z.enum(['success', 'duplicate', 'unknown_location']).optional(),
  visitor_key: visitorKeySchema.optional(),
  before_id: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
});