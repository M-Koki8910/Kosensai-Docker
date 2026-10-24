import { z } from 'zod';

export const POST_STATUSES = ['published', 'review', 'rejected', 'hidden'];
const ADMIN_FILTER_STATUSES = ['pending', ...POST_STATUSES];

const beforeId = z.coerce.number().int().positive().optional();

// 文字数の上限（500 文字）は service で数える。ここでは極端に大きな入力だけ弾く
export const createPostSchema = z.object({ content: z.string().max(2000) }).strict();

export const listPublicSchema = z.object({
  search: z.string().max(100).optional(),
  before_id: beforeId,
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const listAdminSchema = z.object({
  status: z.enum(ADMIN_FILTER_STATUSES).optional(),
  search: z.string().max(100).optional(),
  before_id: beforeId,
  limit: z.coerce.number().int().min(1).max(500).default(100),
});

export const statusChangeSchema = z
  .object({
    status: z.enum(POST_STATUSES),
    reason: z.string().trim().max(200).optional(),
  })
  .strict();

export const reactionSchema = z
  .object({ reaction_type: z.enum(['thumbs_up', 'heart']) })
  .strict();

export const aggregationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(500).default(100),
});

export const idParam = z.coerce.number().int().positive();