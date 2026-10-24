// 投稿や検索語の正規化。制御文字を除き、前後の空白を取る。
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function cleanText(raw) {
  return String(raw ?? '').replace(CONTROL_CHARS, '').trim();
}

// DB の char_length と同じ、文字（コードポイント）単位の長さ
export function codePointLength(text) {
  return [...text].length;
}