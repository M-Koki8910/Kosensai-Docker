// ページ公開設定の書き換え。一時ファイルに書いてから置き換えるため、途中で壊れない。
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { CONFIG_PATH, PUBLIC_ROOT } from '../../config/config.js';
import { AppError } from '../../lib/errors.js';
import { defaultSiteConfig, invalidateSiteConfig } from './site-config.js';

/** 書き換え前に現在の内容を読む。壊れていれば書かずに失敗させる（設定を失わないため） */
function readRawConfig(configPath) {
  try {
    const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('not an object');
    }
    return parsed;
  } catch (error) {
    if (error.code === 'ENOENT') return defaultSiteConfig();
    throw new AppError(500, 'Site config is invalid', 'SITE_CONFIG_INVALID');
  }
}

/**
 * @param {{page?: string, published?: boolean, siteWidePublished?: boolean}} patch
 */
export async function updateSiteConfig(patch, configPath = CONFIG_PATH) {
  const raw = readRawConfig(configPath);

  const pages = { ...(raw.pages ?? {}) };
  if (patch.page !== undefined) {
    pages[patch.page] = patch.published;
  }

  const next = {
    pages,
    siteWidePublished: patch.siteWidePublished ?? (raw.siteWidePublished !== false),
  };

  const tmp = `${configPath}.${process.pid}.${Date.now()}.tmp`;
  await fsp.writeFile(tmp, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  await fsp.rename(tmp, configPath);
  invalidateSiteConfig(configPath);
  return next;
}

/** 公開ディレクトリ内に、そのページの HTML があるかを確かめる */
export async function pageFileExists(page, root = PUBLIC_ROOT) {
  const base = path.resolve(root);
  const file = path.resolve(base, `${page}.html`);
  if (!file.startsWith(base + path.sep)) return false;

  try {
    return (await fsp.stat(file)).isFile();
  } catch {
    return false;
  }
}