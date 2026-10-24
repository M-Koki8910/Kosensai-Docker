// PostgreSQL のエラーを、アプリの業務エラーに変換する。
// 一意制約違反（23505）は、業務的な結果（重複など）として呼び出し元で扱うため、ここでは変換しない。
import {
  AppError,
  BadRequestError,
} from '../lib/errors.js';

export class ServiceUnavailableError extends AppError {
  constructor(message = 'Service temporarily unavailable', code) {
    super(503, message, code);
  }
}

const SQLSTATE_PATTERN = /^[0-9A-Z]{5}$/;
const CONNECTION_ERROR_CODES = new Set(['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'ECONNRESET']);

/**
 * 一意制約違反かどうかを判定する。
 * @param {unknown} error
 * @param {string} [constraint] 制約名（インデックス名）。省略時は一意制約違反すべてを対象にする
 */
export function isUniqueViolation(error, constraint) {
  if (!error || error.code !== '23505') return false;
  return constraint === undefined || error.constraint === constraint;
}

/**
 * DB 由来のエラーを、応答に使えるエラーに変換する。
 * 変換しないものは、そのまま返す（error-handler が 500 にする）。
 * @param {unknown} error
 * @returns {unknown}
 */
export function mapDbError(error) {
  if (!error || typeof error !== 'object') return error;

  const code = error.code;

  if (typeof code === 'string' && CONNECTION_ERROR_CODES.has(code)) {
    return new ServiceUnavailableError();
  }

  if (typeof code !== 'string' || !SQLSTATE_PATTERN.test(code)) {
    return error;
  }

  switch (code) {
    case '23503': // 外部キー違反
      return new BadRequestError('Invalid reference', 'INVALID_REFERENCE');
    case '23514': // CHECK 違反（入力の検証漏れ。ログには残す）
      return new BadRequestError('Invalid value', 'INVALID_VALUE');
    case '57014': // 文のタイムアウト
      return new ServiceUnavailableError();
    default:
      // 23505（一意制約）は呼び出し元で扱う。42501（権限）などは 500 として記録する
      return error;
  }
}