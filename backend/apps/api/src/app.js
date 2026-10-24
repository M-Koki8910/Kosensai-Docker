import express from 'express';
import { BODY_LIMIT } from './config/config.js';
import { apiRouter } from './routes/index.js';
import { createSiteRouter } from './modules/site/index.js';
import { rejectCrossOriginWrite } from './middleware/cross-origin.js';
import { apiNotFound } from './middleware/not-found.js';
import { errorHandler } from './middleware/error-handler.js';

export function createApp(options = {}) {
  const app = express();
  app.disable('x-powered-by');

  // Nginx の 1 段の背後で動く。req.secure（Cookie の Secure 判定）に使う。IP は使わない
  app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS ?? 1));

  app.use('/api', (req, res, next) => {
    res.set({
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    next();
  });

  app.use('/api', rejectCrossOriginWrite);
  app.use('/api', express.json({ limit: BODY_LIMIT }));
  app.use('/api', apiRouter);
  app.use('/api', apiNotFound);

  // 静的配信は STATIC_MODE=express のときだけ有効にする
  if ((process.env.STATIC_MODE ?? 'express') === 'express') {
    app.use(createSiteRouter(options.site));
  }

  app.use(errorHandler);
  return app;
}