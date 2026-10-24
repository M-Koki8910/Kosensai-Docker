import { Router } from 'express';
import * as service from './service.js';
import { eventJoinSchema, limitSchema } from './schema.js';

export const lotteryRouter = Router();

lotteryRouter.post('/entry', async (req, res) => {
  const result = await service.enterLottery(req.visitorKey);
  res.status(result.existing ? 200 : 201).json({
    ok: true,
    existing: result.existing,
    entry: result.entry,
  });
});

lotteryRouter.get('/entry', async (req, res) => {
  res.json({ ok: true, entry: await service.getMyEntry(req.visitorKey) });
});

// POST /api/event-participant は /api 直下に置く（仕様のパス）
export const eventRouter = Router();

eventRouter.post('/event-participant', async (req, res) => {
  const body = eventJoinSchema.parse(req.body ?? {});
  const result = await service.joinEvent(req.visitorKey, body.event_id);
  res.status(result.existing ? 200 : 201).json({ ok: true, existing: result.existing });
});

export const lotteryAdminRouter = Router();

lotteryAdminRouter.get('/lottery', async (req, res) => {
  const limit = limitSchema.parse(req.query.limit);
  res.json({ ok: true, ...(await service.listLottery(limit)) });
});

lotteryAdminRouter.get('/event-participants', async (req, res) => {
  const limit = limitSchema.parse(req.query.limit);
  res.json({ ok: true, ...(await service.listEventParticipations(limit)) });
});