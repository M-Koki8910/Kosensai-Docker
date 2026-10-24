// ページ公開の管理。配信が無効（STATIC_MODE=off）のときは操作させない。
import { CONFIG_PATH } from '../../config/config.js';
import { ConflictError, BadRequestError } from '../../lib/errors.js';
import { LOG_TYPES } from '../../lib/log-types.js';
import { getSiteConfig, updateSiteConfig, pageFileExists } from '../site/index.js';
import { writeLog } from '../logs/index.js';

function assertStaticEnabled() {
  if ((process.env.STATIC_MODE ?? 'express') !== 'express') {
    throw new ConflictError('Static serving is disabled', 'STATIC_DISABLED');
  }
}

export function getPublishState() {
  assertStaticEnabled();
  const config = getSiteConfig(CONFIG_PATH);
  return { pages: config.pages, siteWidePublished: config.siteWidePublished };
}

export async function changePublishState(body) {
  assertStaticEnabled();

  if (body.page !== undefined && !(await pageFileExists(body.page))) {
    throw new BadRequestError('Page file not found', 'PAGE_NOT_FOUND');
  }

  const next = await updateSiteConfig(body, CONFIG_PATH);

  await writeLog(LOG_TYPES.PUBLISH_CHANGED, {
    detail: {
      page: body.page ?? null,
      published: body.published ?? null,
      siteWidePublished: body.siteWidePublished ?? null,
    },
  });

  return { pages: next.pages, siteWidePublished: next.siteWidePublished };
}