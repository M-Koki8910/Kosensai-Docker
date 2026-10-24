import { describe, it, expect } from 'vitest';
import { decide, statusForScore } from '../../src/modules/moderation/decision.js';
import { matchNgRules, validateRulePattern } from '../../src/modules/moderation/rules.js';
import { parseScore } from '../../src/modules/moderation/gemini-client.js';
import { similarity } from '../../src/modules/board/aggregation.js';
import { calculateWeight } from '../../src/modules/lottery/weight-policy.js';
import { parseJst, formatJst } from '../../src/lib/time.js';
import { cleanText, codePointLength } from '../../src/lib/text.js';
import { escapeLike } from '../../src/lib/escape-like.js';

describe('判定の区分', () => {
  it('点数から状態を決める', () => {
    expect(statusForScore(0)).toBe('published');
    expect(statusForScore(30)).toBe('published');
    expect(statusForScore(31)).toBe('review');
    expect(statusForScore(60)).toBe('review');
    expect(statusForScore(61)).toBe('rejected');
  });

  it('NG ルールに一致したら AI を使わず 100 点で拒否する', () => {
    expect(decide({ ngRuleIds: [7], ai: null })).toMatchObject({
      riskScore: 100, status: 'rejected', source: 'ng_rules', detectedRuleIds: [7],
    });
  });

  it('AI が使えなければ保留にする（公開しない）', () => {
    expect(decide({ ai: { ok: false, reason: 'ai_error' } })).toMatchObject({
      status: 'review', source: 'ai_error',
    });
    expect(decide({ ai: { ok: false, reason: 'missing_api_key' } })).toMatchObject({
      status: 'review', source: 'missing_api_key',
    });
  });
});

describe('NG ルールの照合', () => {
  const rules = [
    { id: 1, pattern: 'https?://[^\\s]+', is_regex: true },
    { id: 2, pattern: 'spam', is_regex: false },
  ];

  it('正規表現と部分一致（大文字小文字を区別しない）で照合する', () => {
    expect(matchNgRules('see https://example.com', rules)).toEqual([1]);
    expect(matchNgRules('This is SPAM', rules)).toEqual([2]);
    expect(matchNgRules('ordinary text', rules)).toEqual([]);
  });

  it('不正な正規表現は保存時に拒否する', () => {
    expect(() => validateRulePattern('(', true)).toThrow();
    expect(() => validateRulePattern('(', false)).not.toThrow();
  });
});

describe('AI の応答の解釈', () => {
  it('点数を取り出し、範囲に収める', () => {
    expect(parseScore('{"score": 42}')).toBe(42);
    expect(parseScore('{"score": 150}')).toBe(100);
    expect(parseScore('not json')).toBeNull();
    expect(parseScore('{"other": 1}')).toBeNull();
  });
});

describe('類似度', () => {
  it('同一の文は 1、無関係な文は小さな値になる', () => {
    expect(similarity('明日は雨です', '明日は雨です')).toBe(1);
    expect(similarity('明日は雨です', '猫が好きです')).toBeLessThan(0.3);
  });
});

describe('抽選の重み', () => {
  it('取得割合とイベント参加を足す', () => {
    expect(calculateWeight({ acquiredCount: 6, totalStamps: 12, eventWeightSum: 1 })).toBe(3);
  });

  it('地点総数が 0 のときはスタンプの項を 0 にする', () => {
    expect(calculateWeight({ acquiredCount: 0, totalStamps: 0, eventWeightSum: 0 })).toBe(1);
  });
});

describe('時刻の変換', () => {
  it('日本時間を UTC に変換する', () => {
    expect(parseJst('2026-10-10T10:00').toISOString()).toBe('2026-10-10T01:00:00.000Z');
  });

  it('存在しない日付は null', () => {
    expect(parseJst('2026-02-31')).toBeNull();
  });

  it('UTC の値を日本時間の文字列にする', () => {
    expect(formatJst(new Date('2026-10-10T01:00:00Z'))).toBe('2026-10-10 10:00:00');
  });
});

describe('文字列の処理', () => {
  it('制御文字を除き、前後の空白を取る。文字数はコードポイントで数える', () => {
    expect(cleanText('  a\u0007b  ')).toBe('ab');
    expect(codePointLength('😀😀')).toBe(2);
  });

  it('LIKE の特殊文字をエスケープする', () => {
    expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\');
  });
});