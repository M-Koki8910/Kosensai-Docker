// 書き込み系リクエストの同一オリジン検査（現行の isSameOrigin / rejectCrossOriginWrite 相当）。
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function rejectCrossOriginWrite(req, res, next) {
  if (!WRITE_METHODS.has(req.method) || isSameOrigin(req)) {
    return next();
  }
  return res.status(403).json({ ok: false, error: 'Forbidden origin' });
}

function isSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;

  try {
    return new URL(origin).host === (req.headers.host || 'localhost');
  } catch {
    return false;
  }
}