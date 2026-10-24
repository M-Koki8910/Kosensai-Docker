import { Router } from 'express';
import { idParam } from '../board/schema.js';
import * as service from './service.js';
import { ngRuleCreateSchema, ngRuleUpdateSchema, ngTestSchema, moderationLogQuery } from './schema.js';

export const moderationAdminRouter = Router();

moderationAdminRouter.get('/ng-rules', async (req, res) => {
  res.json({ ok: true, rules: await service.listRules() });
});

moderationAdminRouter.post('/ng-rules', async (req, res) => {
  const body = ngRuleCreateSchema.parse(req.body ?? {});
  res.status(201).json({ ok: true, rule: await service.createRule(body) });
});

// 「/:id」より前に定義する（test は POST のみなので衝突はないが、読みやすさのため）
moderationAdminRouter.post('/ng-rules/test', async (req, res) => {
  const body = ngTestSchema.parse(req.body ?? {});
  res.json({ ok: true, ...(await service.testRules(body.content)) });
});

moderationAdminRouter.get('/ng-rules/:id', async (req, res) => {
  res.json({ ok: true, rule: await service.getRule(idParam.parse(req.params.id)) });
});

moderationAdminRouter.patch('/ng-rules/:id', async (req, res) => {
  const id = idParam.parse(req.params.id);
  const body = ngRuleUpdateSchema.parse(req.body ?? {});
  res.json({ ok: true, rule: await service.updateRule(id, body) });
});

moderationAdminRouter.delete('/ng-rules/:id', async (req, res) => {
  await service.deleteRule(idParam.parse(req.params.id));
  res.json({ ok: true });
});

moderationAdminRouter.post('/ng-rules/:id/toggle', async (req, res) => {
  const rule = await service.toggleRule(idParam.parse(req.params.id));
  res.json({ ok: true, enabled: rule.enabled, rule });
});

moderationAdminRouter.get('/moderation-logs', async (req, res) => {
  const query = moderationLogQuery.parse(req.query);
  res.json({ ok: true, logs: await service.listModerationLogs(query) });
});