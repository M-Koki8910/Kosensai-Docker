// 静的配信モジュールの公開口。公開制御 → 静的ファイル配信の順に処理する。
import express from 'express';
import { CONFIG_PATH, PUBLIC_ROOT } from '../../config/config.js';
import { createPageGate } from './page-gate.js';
import { createStaticHandler } from './static-server.js';

export function createSiteRouter({ publicRoot = PUBLIC_ROOT, configPath = CONFIG_PATH } = {}) {
  const router = express.Router();
  router.use(createPageGate({ configPath }));
  router.use(createStaticHandler({ publicRoot }));
  return router;
}

export { getSiteConfig, defaultSiteConfig, invalidateSiteConfig } from './site-config.js';
export { updateSiteConfig, pageFileExists } from './publish.js';