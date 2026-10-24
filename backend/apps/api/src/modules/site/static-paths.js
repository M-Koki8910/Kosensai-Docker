// パスの解釈・解決・拒否判定。
import path from 'node:path';
import {
  PUBLIC_ROOT,
  STATIC_ASSET_PREFIXES,
  STATIC_DENIED_EXTENSIONS,
  STATIC_DENIED_NAMES,
} from '../../config/config.js';

/**
 * URL のパスを公開制御用のページ名に変換する。
 * 例: "/About/Company.html" → "about/company"、"/" → "index"
 */
export function toPageName(pathname) {
  const page = pathname
    .replace(/^\/+/, '')
    .replace(/\.html$/, '')
    .toLowerCase();
  return page || 'index';
}

/** 公開制御の対象外とする静的アセットかどうか */
export function isStaticAssetPath(pathname) {
  if (STATIC_ASSET_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return true;
  }
  const ext = path.extname(pathname).toLowerCase();
  return ext !== '' && ext !== '.html';
}

/**
 * URL のパスを、公開ディレクトリ内の実ファイルパスに変換する。
 * 公開ディレクトリの外を指す場合や、配信を拒否する場合は null を返す。
 * @param {string} pathname  パーセントエンコードされたパス
 * @param {string} [root]
 * @returns {string|null}
 */
export function resolveStaticPath(pathname, root = PUBLIC_ROOT) {
  if (pathname === '/' || pathname === '') {
    return path.join(root, 'index.html');
  }

  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  if (decoded.includes('\0')) return null;

  // 先頭に "." を付けて、絶対パスとして解釈されないようにする
  const resolved = path.resolve(root, `.${decoded}`);
  const relative = path.relative(root, resolved);

  const isOutside =
    relative === '..' ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative);

  if (!relative || isOutside) return null;
  if (isDeniedStaticPath(resolved, root)) return null;

  return resolved;
}

/**
 * 配信を拒否するファイルかどうか。
 * 隠しファイル（.env, .git など）は、どの階層にあっても拒否する。
 */
export function isDeniedStaticPath(filePath, root = PUBLIC_ROOT) {
  const segments = path.relative(root, filePath).split(path.sep);

  if (segments.some((segment) => segment.startsWith('.'))) {
    return true;
  }

  const name = segments[segments.length - 1];
  if (STATIC_DENIED_NAMES.has(name)) return true;

  return STATIC_DENIED_EXTENSIONS.has(path.extname(name).toLowerCase());
}