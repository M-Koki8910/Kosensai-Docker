import { Router } from 'express';
import { z } from 'zod';
import * as service from './service.js';

export const visitorRouter = Router();

visitorRouter.get('/me', (req, res) => {
  res.json({ ok: true });
});

export const visitorAdminRouter = Router();

visitorAdminRouter.get('/visitors', async (req, res) => {
  const limit = z.coerce.number().int().min(1).max(500).default(100).parse(req.query.limit);
  res.json({ ok: true, ...(await service.listVisitors(limit)) });
});