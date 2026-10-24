// アプリケーションの定数とパス。
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CONFIG_DIR = path.dirname(fileURLToPath(import.meta.url));

// src/config → apps/api
export const API_ROOT = path.resolve(CONFIG_DIR, '..', '..');
export const PUBLIC_ROOT =
  process.env.PUBLIC_ROOT || path.join(API_ROOT, 'public', 'dist');
export const CONFIG_PATH = path.join(API_ROOT, 'config.json');

export const SESSION_COOKIE_NAME = 'session_id';
export const BODY_LIMIT = '64kb';

// ページ公開設定の既定の対象ページ（ファイル名は小文字、拡張子なし）
export const DEFAULT_PAGES = [
  'index',
  'about/about',
  'enjoy/guest',
  'enjoy/shop',
  'enjoy/event',
  'enjoy/stamp-rally',
  'other/lottery-entry',
  'lottery-guide',
  'lottery-prizes',
  'venue/schedule',
  'about/company',
  'venue/map',
  'other/announcements',
  'other/bulletin',
  'access',
];

// 公開制御の対象外にするページ（エラーページとログイン）
export const PAGE_GATE_EXEMPT_PAGES = new Set([
  'login',
  'error/closed',
  'error/unpublished',
]);

// 公開制御の対象外にする静的アセットのパス
export const STATIC_ASSET_PREFIXES = ['/css/', '/js/', '/img/', '/assets/', '/data/'];

// 配信を拒否するファイル名と拡張子
export const STATIC_DENIED_NAMES = new Set(['package-lock.json', 'stamp.db']);
export const STATIC_DENIED_EXTENSIONS = new Set([
  '.db',
  '.sqlite',
  '.sqlite3',
  '.env',
  '.pem',
  '.key',
]);