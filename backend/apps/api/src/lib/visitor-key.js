// Cookie の UUID から、DB に保存する仮名の識別子を求める。
import crypto from 'node:crypto';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isVisitorUuid(value) {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

let cachedSecret = null;

function getSecret() {
  if (cachedSecret) return cachedSecret;
  const secret = process.env.VISITOR_KEY_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('VISITOR_KEY_SECRET must be set (32 characters or more)');
  }
  cachedSecret = secret;
  return secret;
}

/** 64 文字の 16 進数を返す。生の UUID は保存しない */
export function toVisitorKey(visitorUuid) {
  return crypto
    .createHmac('sha256', getSecret())
    .update(visitorUuid.toLowerCase())
    .digest('hex');
}