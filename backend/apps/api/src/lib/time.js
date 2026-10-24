// 日本時間（JST）と UTC の変換。保存は UTC、入出力の文字列は JST で扱う。
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const JST_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/;

/**
 * "YYYY-MM-DD" または "YYYY-MM-DDTHH:mm"（日本時間）を Date にする。
 * 存在しない日付（2 月 31 日など）は null を返す。
 */
export function parseJst(value) {
  const match = JST_PATTERN.exec(String(value ?? ''));
  if (!match) return null;

  const [, year, month, day, hour = '00', minute = '00'] = match;
  const date = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour) - 9, Number(minute))
  );
  if (Number.isNaN(date.getTime())) return null;
  if (formatJst(date).slice(0, 10) !== `${year}-${month}-${day}`) return null;
  return date;
}

/** Date を "YYYY-MM-DD HH:mm:ss"（日本時間）の文字列にする */
export function formatJst(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  return new Date(date.getTime() + JST_OFFSET_MS).toISOString().slice(0, 19).replace('T', ' ');
}