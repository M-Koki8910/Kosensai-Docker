// 静的ファイルの配信（React SPA のビルド成果物を含む）。
// Content-Type、ETag、Range などは Express の sendFile（send モジュール）に任せる。
import fs from 'node:fs/promises';
import path from 'node:path';
import { PUBLIC_ROOT } from '../../config/config.js';
import { requestPathname } from '../../lib/request-path.js';
import { resolveStaticPath } from './static-paths.js';

export function createStaticHandler({ publicRoot = PUBLIC_ROOT } = {}) {
  const notFoundPage = path.join(publicRoot, 'error', '404notfound.html');
  const indexHtmlPath = path.join(publicRoot, 'index.html');

  async function sendNotFound(res) {
    try {
      const body = await fs.readFile(notFoundPage);
      res
        .status(404)
        .set({
          'Content-Type': 'text/html; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
        })
        .send(body);
    } catch {
      res
        .status(404)
        .set({
          'Content-Type': 'text/plain; charset=utf-8',
          'X-Content-Type-Options': 'nosniff',
        })
        .send('Not found');
    }
  }

  return async function serveStatic(req, res, next) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.set('Allow', 'GET, HEAD');
      return res.status(405).send('Method not allowed');
    }

    const pathname = requestPathname(req);
    const filePath = resolveStaticPath(pathname, publicRoot);
    if (!filePath) {
      return sendNotFound(res);
    }

    let stat = null;
    try {
      stat = await fs.stat(filePath);
    } catch {
      stat = null;
    }

    // 実ファイルが存在する場合は静的ファイルとして配信
    if (stat && stat.isFile()) {
      const isHtml = path.extname(filePath).toLowerCase() === '.html';

      return res.sendFile(
        filePath,
        {
          dotfiles: 'deny',
          cacheControl: false,
          headers: {
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'same-origin',
            'Cache-Control': isHtml ? 'no-store' : 'public, max-age=300',
          },
        },
        (err) => {
          if (!err || res.headersSent) return;
          if (err.code === 'ENOENT' || err.status === 404) {
            return sendNotFound(res);
          }
          next(err);
        }
      );
    }

    // ファイルが存在しない場合:
    // 静的アセット（拡張子を持つファイル、ただし .html 以外）のリクエストは 404 を返す
    const ext = path.extname(pathname).toLowerCase();
    if (ext !== '' && ext !== '.html') {
      return sendNotFound(res);
    }

    // SPA クライアントサイドルーティングのためのフォールバック（index.html を配信）
    res.sendFile(
      indexHtmlPath,
      {
        dotfiles: 'deny',
        cacheControl: false,
        headers: {
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'same-origin',
          'Cache-Control': 'no-store',
        },
      },
      (err) => {
        if (!err || res.headersSent) return;
        if (err.code === 'ENOENT' || err.status === 404) {
          return sendNotFound(res);
        }
        next(err);
      }
    );
  };
}
