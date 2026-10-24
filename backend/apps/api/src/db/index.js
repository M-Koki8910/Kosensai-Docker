// DB 接続の公開口。接続プールを作り、トランザクションとエラー変換を再エクスポートする。
import pg from 'pg';
import { registerTypeParsers } from './types.js';

registerTypeParsers();

const DEFAULT_POOL_MAX = 10;
const DEFAULT_STATEMENT_TIMEOUT_MS = 5000;
const IDLE_TIMEOUT_MS = 30_000;

/**
 * 接続プールを作る。アプリ用の接続（kosensai_app）だけを扱う。
 * マイグレーションは owner の接続を使うため、ここでは扱わない。
 * @param {NodeJS.ProcessEnv | Record<string, string>} [env]
 */
export function createPool(env = process.env) {
  const connectionString = env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required');
  }

  const max = parsePositiveInt(env.DATABASE_POOL_MAX, DEFAULT_POOL_MAX, 'DATABASE_POOL_MAX');
  const statementTimeoutMs = parsePositiveInt(
    env.DATABASE_STATEMENT_TIMEOUT_MS,
    DEFAULT_STATEMENT_TIMEOUT_MS,
    'DATABASE_STATEMENT_TIMEOUT_MS'
  );

  const pool = new pg.Pool({
    connectionString,
    max,
    idleTimeoutMillis: IDLE_TIMEOUT_MS,
    application_name: 'kosensai-api',
    // 接続ごとの設定。表示用のタイムゾーンは日本時間にする（保存値は UTC のまま）
    options: `-c statement_timeout=${statementTimeoutMs} -c timezone=Asia/Tokyo`,
  });

  // アイドル中の接続が切れても、プロセスを落とさない
  pool.on('error', (error) => {
    console.error('[db] idle client error:', error.code ?? error.message);
  });

  return pool;
}

/** 疎通確認。起動時と監視用 */
export async function pingDb(pool) {
  await pool.query('SELECT 1');
}

export async function closePool(pool) {
  await pool.end();
}

function parsePositiveInt(raw, fallback, name) {
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
}

export { withTransaction } from './transaction.js';
export { isUniqueViolation, mapDbError } from './errors.js';