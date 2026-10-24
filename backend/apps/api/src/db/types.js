// PostgreSQL の型を JavaScript の値に変換する。プロセス内で一度だけ登録する。
import pg from 'pg';

const INT8 = 20;     // bigint
const NUMERIC = 1700;

let registered = false;

export function registerTypeParsers() {
  if (registered) return;
  registered = true;

  // identity の ID（bigint）は運用上 2^53 未満のため Number にする
  pg.types.setTypeParser(INT8, (value) => Number(value));

  // 重みは小数点以下 4 桁。Number で扱う
  pg.types.setTypeParser(NUMERIC, (value) => Number(value));
}