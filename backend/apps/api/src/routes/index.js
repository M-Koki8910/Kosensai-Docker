// /api 配下のルーティングを集約する。
import { Router } from 'express';
import { visitorSession } from '../middleware/visitor-session.js';
import { visitorRouter, visitorAdminRouter } from '../modules/visitors/index.js';
import { stampRouter, surveyRouter, stampAdminRouter } from '../modules/stamps/index.js';
import { lotteryRouter, eventRouter, lotteryAdminRouter } from '../modules/lottery/index.js';
import { boardRouter, boardAdminRouter } from '../modules/board/index.js';
import { announcementPublicRouter, announcementAdminRouter } from '../modules/announcements/index.js';
import { moderationAdminRouter } from '../modules/moderation/index.js';
import { adminOpsRouter } from '../modules/admin/index.js';

export const apiRouter = Router();

apiRouter.get('/health', (req, res) => {
  res.json({ ok: true });
});

// 管理系（Nginx の Basic 認証の後ろ）。訪問者 Cookie は発行しない
const adminRouter = Router();
adminRouter.use(
  adminOpsRouter,
  visitorAdminRouter,
  stampAdminRouter,
  lotteryAdminRouter,
  boardAdminRouter,
  moderationAdminRouter,
  announcementAdminRouter
);
adminRouter.use((req, res) => {
  res.status(404).json({ ok: false, error: 'Not found' });
});
apiRouter.use('/admin', adminRouter);

// 訪問者 Cookie が不要な公開 API
apiRouter.use('/announcements', announcementPublicRouter);

// 公開系（訪問者 Cookie を確認し、visitorKey を解決する）
apiRouter.use(visitorSession);
apiRouter.use('/visitor', visitorRouter);
apiRouter.use('/stamp', stampRouter);
apiRouter.use(surveyRouter);
apiRouter.use('/lottery', lotteryRouter);
apiRouter.use(eventRouter);
apiRouter.use('/posts', boardRouter);