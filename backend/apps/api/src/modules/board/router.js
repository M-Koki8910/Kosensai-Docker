import { Router } from 'express';
import { TooManyRequestsError } from '../../lib/errors.js';
import { createKeyedLimiter } from '../../lib/rate-limit.js';
import * as service from './service.js';
import {
  createPostSchema,
  listPublicSchema,
  listAdminSchema,
  statusChangeSchema,
  reactionSchema,
  aggregationQuerySchema,
  idParam,
} from './schema.js';

// 投稿は訪問者ごとに 10 分で 5 件まで
const postLimiter = createKeyedLimiter({ windowMs: 10 * 60_000, max: 5 });

// ---- 公開 ----
export const boardRouter = Router();

boardRouter.get('/', async (req, res) => {
  const query = listPublicSchema.parse(req.query);
  res.json({
    ok: true,
    ...(await service.listPublicPosts({
      visitorKey: req.visitorKey,
      search: query.search,
      beforeId: query.before_id,
      limit: query.limit,
    })),
  });
});

boardRouter.post('/', async (req, res) => {
  if (!postLimiter(req.visitorKey)) {
    throw new TooManyRequestsError('Too many posts', 'RATE_LIMITED');
  }
  const body = createPostSchema.parse(req.body ?? {});
  const result = await service.createPost({ visitorKey: req.visitorKey, content: body.content });
  res.status(201).json({ ok: true, ...result });
});

boardRouter.post('/:id/reactions', async (req, res) => {
  const postId = idParam.parse(req.params.id);
  const body = reactionSchema.parse(req.body ?? {});
  res.json({
    ok: true,
    ...(await service.toggleReaction({
      visitorKey: req.visitorKey,
      postId,
      reactionType: body.reaction_type,
    })),
  });
});

// ---- 管理（/api/admin の下に載る）----
export const boardAdminRouter = Router();

boardAdminRouter.get('/posts', async (req, res) => {
  const query = listAdminSchema.parse(req.query);
  res.json({ ok: true, posts: await service.listAdminPosts(query) });
});

boardAdminRouter.patch('/posts/:id/status', async (req, res) => {
  const postId = idParam.parse(req.params.id);
  const body = statusChangeSchema.parse(req.body ?? {});
  res.json({ ok: true, ...(await service.changePostStatus(postId, body)) });
});

boardAdminRouter.delete('/posts/:id', async (req, res) => {
  await service.deletePost(idParam.parse(req.params.id));
  res.json({ ok: true });
});

boardAdminRouter.get('/post-aggregations', async (req, res) => {
  const { limit } = aggregationQuerySchema.parse(req.query);
  res.json({ ok: true, aggregations: await service.listAggregations(limit) });
});