// NG ルールの検証と照合（純粋関数）
import { BadRequestError } from '../../lib/errors.js';

/** 正規表現の構文だけを保存時に確かめる */
export function validateRulePattern(pattern, isRegex) {
  if (!isRegex) return;
  try {
    new RegExp(pattern, 'i');
  } catch {
    throw new BadRequestError('Invalid regex pattern', 'INVALID_PATTERN');
  }
}

/**
 * 一致したルールの id を返す。
 * 通常の文字列は大文字小文字を区別せず部分一致させる。
 * 正規表現の管理は管理者だけが行う（長さは 500 文字まで）。
 */
export function matchNgRules(content, rules) {
  const lower = content.toLowerCase();
  const ids = [];

  for (const rule of rules) {
    try {
      const hit = rule.is_regex
        ? new RegExp(rule.pattern, 'i').test(content)
        : lower.includes(rule.pattern.toLowerCase());
      if (hit) ids.push(rule.id);
    } catch {
      // 保存時に検証しているため通常は起こらない。起きても他のルールの判定は続ける
      console.error('[moderation] skipped invalid rule', rule.id);
    }
  }
  return ids;
}