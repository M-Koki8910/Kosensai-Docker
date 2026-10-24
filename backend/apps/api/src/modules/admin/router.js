import { Router } from 'express';
import { parseJst } from '../../lib/time.js';
import { listLogs } from '../logs/index.js';
import { getSummary } from './summary.js';
import { getPublishState, changePublishState } from './publish.js';
import { logQuery, publishSchema } from './schema.js';

export const adminOpsRouter = Router();

adminOpsRouter.get('/summary', async (req, res) => {
  res.json({ ok: true, summary: await getSummary() });
});

adminOpsRouter.get('/logs', async (req, res) => {
  const query = logQuery.parse(req.query);
  const logs = await listLogs({
    type: query.type,
    from: query.from ? parseJst(query.from) : undefined,
    to: query.to ? parseJst(query.to) : undefined,
    beforeId: query.before_id,
    limit: query.limit,
  });
  res.json({ ok: true, logs });
});

adminOpsRouter.get('/publish', (req, res) => {
  res.json({ ok: true, ...getPublishState() });
});

adminOpsRouter.post('/publish', async (req, res) => {
  const body = publishSchema.parse(req.body ?? {});
  res.json({ ok: true, ...(await changePublishState(body)) });
});