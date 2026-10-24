// 共通エラー処理。詳細はサーバーのログに出し、応答には出さない。
import { ZodError } from 'zod';
import { AppError } from '../lib/errors.js';
import { mapDbError } from '../db/index.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ ok: false, error: 'Invalid JSON' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ ok: false, error: 'Request body too large' });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({ ok: false, error: 'Invalid request', code: 'INVALID_INPUT' });
  }

  const mapped = mapDbError(err);
  if (mapped instanceof AppError) {
    const body = { ok: false, error: mapped.message };
    if (mapped.code) body.code = mapped.code;
    return res.status(mapped.status).json(body);
  }

  console.error('[error]', req.method, req.originalUrl, mapped?.code ?? '', mapped?.message ?? mapped);
  return res.status(500).json({ ok: false, error: 'Internal server error' });
}