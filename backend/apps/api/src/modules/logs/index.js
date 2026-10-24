import { getPool } from '../../db/instance.js';
import { LOG_TYPES } from '../../lib/log-types.js';
import * as repo from './repository.js';

export { LOG_TYPES };

/**
 * 操作ログを書く。失敗しても本処理は止めない。
 * トランザクションの中では使わず、コミット後に呼ぶこと。
 */
export async function writeLog(type, { visitorKey = null, detail = null } = {}, db = getPool()) {
  try {
    await repo.insertLog(db, { type, visitorKey, detail });
  } catch (error) {
    console.error('[logs] write failed:', type, error.code ?? error.message);
  }
}

export async function listLogs({ type, from, to, beforeId, limit }) {
  return repo.selectLogs(getPool(), { type, from, to, beforeId, limit });
}