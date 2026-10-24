import { z } from 'zod';

const beforeId = z.coerce.number().int().positive().optional();

export const ngRuleCreateSchema = z
  .object({
    pattern: z.string().trim().min(1).max(500),
    is_regex: z.boolean().default(false),
    risk_score: z.number().int().min(0).max(100),
    description: z.string().trim().max(200).nullable().optional(),
    enabled: z.boolean().default(true),
  })
  .strict();

export const ngRuleUpdateSchema = ngRuleCreateSchema.partial().strict();

export const ngTestSchema = z.object({ content: z.string().trim().min(1).max(500) }).strict();

export const moderationLogQuery = z.object({
  post_id: beforeId,
  before_id: beforeId,
  limit: z.coerce.number().int().min(1).max(500).default(100),
});