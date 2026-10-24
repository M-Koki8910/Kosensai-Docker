// アプリ全体で共有する接続プール。
import { createPool } from './index.js';

let pool = null;

export function getPool() {
  if (!pool) {
    pool = createPool(process.env);
  }
  return pool;
}