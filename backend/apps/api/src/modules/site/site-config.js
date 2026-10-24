// ページ公開設定（config.json）の読み込み。
// 更新時刻が変わったときだけ再読み込みする。壊れたファイルは上書きせず、既定値で動作する。
import fs from 'node:fs';
import { CONFIG_PATH, DEFAULT_PAGES } from '../../config/config.js';

const cache = new Map(); // configPath -> { mtimeMs, value }

export function defaultSiteConfig() {
  return {
    pages: Object.fromEntries(DEFAULT_PAGES.map((page) => [page, true])),
    siteWidePublished: true,
  };
}

/**
 * 公開設定を取得する。
 * 設定ファイルが存在しなければ既定値で作成する。
 * @param {string} [configPath]
 */
export function getSiteConfig(configPath = CONFIG_PATH) {
  let stat;
  try {
    stat = fs.statSync(configPath);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return createConfigFile(configPath);
    }
    console.error('Failed to read site config:', err);
    return defaultSiteConfig();
  }

  const cached = cache.get(configPath);
  if (cached && cached.mtimeMs === stat.mtimeMs) {
    return cached.value;
  }

  let value;
  try {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    value = normalizeSiteConfig(raw);
  } catch (err) {
    // 壊れた設定ファイルは上書きしない（内容を失わないため）
    console.error('Failed to parse site config. Using defaults:', err);
    value = defaultSiteConfig();
  }

  cache.set(configPath, { mtimeMs: stat.mtimeMs, value });
  return value;
}

function createConfigFile(configPath) {
  const value = defaultSiteConfig();
  try {
    fs.writeFileSync(configPath, JSON.stringify(value, null, 2), { flag: 'wx' });
  } catch (err) {
    if (err.code !== 'EEXIST') {
      console.error('Failed to write site config:', err);
    }
  }
  return value;
}

function normalizeSiteConfig(raw) {
  const pages = raw && typeof raw.pages === 'object' && raw.pages !== null ? raw.pages : {};

  const normalizedPages = Object.fromEntries(
    Object.entries(pages)
      .filter(([, published]) => typeof published === 'boolean')
      .map(([page, published]) => [page.toLowerCase().trim(), published])
  );

  return {
    pages: normalizedPages,
    // false のときだけ非公開。それ以外（未指定を含む）は公開扱い
    siteWidePublished: raw?.siteWidePublished !== false,
  };
}

/** 設定ファイルを書き換えた後に、キャッシュを捨てる */
export function invalidateSiteConfig(configPath = CONFIG_PATH) {
  cache.delete(configPath);
}