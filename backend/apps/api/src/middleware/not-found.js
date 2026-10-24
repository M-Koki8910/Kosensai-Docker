// /api 配下で、どのルートにも一致しなかった場合の応答。
export function apiNotFound(req, res) {
  res.status(404).json({ ok: false, error: 'Not found' });
}