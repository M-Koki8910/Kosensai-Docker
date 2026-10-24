// リクエストのパス名を取得する（クエリ文字列は含まない、パーセントエンコードは残す）。
export function requestPathname(req) {
  // "//" で始まるパスでホスト名として解釈されないように、先頭のスラッシュを1つにまとめる
  const target = req.originalUrl.replace(/^\/+/, '/');
  return new URL(target, 'http://localhost').pathname;
}