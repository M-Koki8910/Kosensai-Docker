import { z } from 'zod';

export const IMPORTANCE = ['normal', 'important', 'urgent'];

// 日本時間の "YYYY-MM-DD" または "YYYY-MM-DDTHH:mm"。妥当性は service の parseJst で確かめる
const jstString = z.string().max(20).regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/);

export const announcementCreateSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    content: z.string().trim().min(1).max(5000),
    importance: z.enum(IMPORTANCE).default('normal'),
    always_publish: z.boolean().default(false),
    published_at: jstString.nullable().optional(),
    expires_at: jstString.nullable().optional(),
  })
  .strict();

export const announcementUpdateSchema = announcementCreateSchema.partial().strict();

export const announcementListQuery = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(100),
});