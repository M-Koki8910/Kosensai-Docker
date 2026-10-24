import { Router } from 'express';
import { z } from 'zod';
import { TooManyRequestsError } from '../../lib/errors.js';
import { createKeyedLimiter } from '../../lib/rate-limit.js';
import { surveySchema } from '../visitors/index.js';
import * as service from './service.js';
import { scanSchema, stampIdSchema, eventFilterSchema, visitorKeySchema } from './schema.js';

// 読み取りは訪問者ごとに 1 分 30 件まで
const scanLimiter = createKeyedLimiter({ windowMs: 60_000, max: 30 });

export const stampRouter = Router();

stampRouter.get('/me', async (req, res) => {
  res.json({ ok: true, ...(await service.getStatus(req.visitorKey)) });
});

stampRouter.post('/scan', async (req, res) => {
  if (!scanLimiter(req.visitorKey)) {
    throw new TooManyRequestsError('Too many scans', 'RATE_LIMITED');
  }

  const body = scanSchema.parse(req.body ?? {});
  const result = await service.recordScan({
    visitorKey: req.visitorKey,
    code: body.code,
    scanSessionId: body.scan_session_id ?? null,
    clientNonce: body.client_nonce ?? null,
    clientAt: body.client_at ? new Date(body.client_at) : null,
    device: req.device,
    requestId: req.requestId,
  });

  res.json({ ok: true, ...result });
});

stampRouter.get('/go/:stampId', async (req, res) => {
  const stampId = stampIdSchema.parse(req.params.stampId);
  const href = await service.recordOpenLink({
    visitorKey: req.visitorKey,
    stampId,
    device: req.device,
    requestId: req.requestId,
  });
  res.redirect(302, href);
});

// POST /api/stamp-survey は /api 直下に置く（仕様のパス）
export const surveyRouter = Router();

surveyRouter.post('/stamp-survey', async (req, res) => {
  const answers = surveySchema.parse(req.body ?? {});
  await service.recordSurvey({
    visitorKey: req.visitorKey,
    answers,
    device: req.device,
    requestId: req.requestId,
  });
  res.json({ ok: true });
});

export const stampAdminRouter = Router();

stampAdminRouter.get('/stamp-events', async (req, res) => {
  const query = eventFilterSchema.parse(req.query);
  const events = await service.listEvents(query);
  res.json({ ok: true, events, next_before_id: events.at(-1)?.id ?? null });
});

stampAdminRouter.get('/stamp-events.csv', async (req, res) => {
  const query = eventFilterSchema.omit({ limit: true, before_id: true }).parse(req.query);
  const csv = await service.exportCsv(query);
  res
    .set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="stamp-events.csv"',
      'Cache-Control': 'no-store',
    })
    .send(csv);
});

stampAdminRouter.get('/stamp-events/:id', async (req, res) => {
  const id = z.coerce.number().int().positive().parse(req.params.id);
  res.json({ ok: true, event: await service.getEvent(id) });
});

stampAdminRouter.get('/visitors/:visitorKey/timeline', async (req, res) => {
  const visitorKey = visitorKeySchema.parse(req.params.visitorKey);
  res.json({ ok: true, events: await service.getTimeline(visitorKey) });
});

stampAdminRouter.get('/stamp-summary', async (req, res) => {
  res.json({ ok: true, summary: await service.getSummary() });
});