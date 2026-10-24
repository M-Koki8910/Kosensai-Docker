// ページ公開制御。非公開のページは専用のエラーページへリダイレクトする。
import { CONFIG_PATH, PAGE_GATE_EXEMPT_PAGES } from '../../config/config.js';
import { requestPathname } from '../../lib/request-path.js';
import { getSiteConfig } from './site-config.js';
import { isStaticAssetPath, toPageName } from './static-paths.js';

export function createPageGate({ configPath = CONFIG_PATH } = {}) {
  return function pageGate(req, res, next) {
    const pathname = requestPathname(req);

    if (isStaticAssetPath(pathname)) {
      return next();
    }

    const page = toPageName(pathname);
    if (PAGE_GATE_EXEMPT_PAGES.has(page)) {
      return next();
    }

    const config = getSiteConfig(configPath);

    if (config.siteWidePublished === false) {
      return res.redirect(302, '/error/closed.html');
    }

    if (config.pages[page] === false) {
      return res.redirect(302, '/error/unpublished.html');
    }

    return next();
  };
}