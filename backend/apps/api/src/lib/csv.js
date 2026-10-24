// CSV 出力。先頭が = + - @ の値は数式として解釈されないよう ' を付ける。
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function toCsv(headers, rows) {
  const escape = (value) => {
    if (value === null || value === undefined) return '';
    let text = value instanceof Date ? value.toISOString() : String(value);
    if (FORMULA_PREFIX.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((header) => escape(row[header])).join(','));
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}