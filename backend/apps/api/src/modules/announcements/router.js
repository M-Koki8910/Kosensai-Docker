import { Router } from 'express';
import * as service from './service.js';
import { announcementCreateSchema, announcementUpdateSchema, announcementListQuery } from './schema.js';
import { idParam } from '../board/schema.js';

// ---- 公開 ----
export const announcementPublicRouter = Router();

announcementPublicRouter.get('/', async (req, res) => {
  res.json({ ok: true, announcements: await service.listPublic() });
});

// ---- 管理（/api/admin の下に載る）----
export const announcementAdminRouter = Router();

announcementAdminRouter.get('/announcements', async (req, res) => {
  const { limit } = announcementListQuery.parse(req.query);
  res.json({ ok: true, announcements: await service.listAll(limit) });
});

announcementAdminRouter.post('/announcements', async (req, res) => {
  const body = announcementCreateSchema.parse(req.body ?? {});
  res.status(201).json({ ok: true, announcement: await service.createAnnouncement(body) });
});

announcementAdminRouter.patch('/announcements/:id', async (req, res) => {
  const id = idParam.parse(req.params.id);
  const body = announcementUpdateSchema.parse(req.body ?? {});
  res.json({ ok: true, announcement: await service.updateAnnouncement(id, body) });
});

announcementAdminRouter.delete('/announcements/:id', async (req, res) => {
  await service.deleteAnnouncement(idParam.parse(req.params.id));
  res.json({ ok: true });
});