// ILIKE の特殊文字（\ % _）をエスケープする。検索語を部分一致としてそのまま使うため。
export function escapeLike(text) {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}