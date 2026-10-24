// 判定結果から、投稿の状態とリスク点数を決める（純粋関数）
export const PUBLISH_MAX = 30;
export const REVIEW_MAX = 60;
// 判定できなかった投稿の点数。保留（review）の下限
export const REVIEW_FALLBACK_SCORE = 31;

export function clampScore(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return null;
  return Math.min(100, Math.max(0, n));
}

export function statusForScore(score) {
  if (score <= PUBLISH_MAX) return 'published';
  if (score <= REVIEW_MAX) return 'review';
  return 'rejected';
}

/**
 * @param {object} input
 * @param {number[]} [input.ngRuleIds]  一致した NG ルールの id
 * @param {{ok: true, score: number} | {ok: false, reason: string} | null} [input.ai]
 */
export function decide({ ngRuleIds = [], ai = null }) {
  if (ngRuleIds.length > 0) {
    return {
      riskScore: 100,
      status: 'rejected',
      source: 'ng_rules',
      detectedRuleIds: ngRuleIds,
    };
  }

  if (!ai || !ai.ok) {
    return {
      riskScore: REVIEW_FALLBACK_SCORE,
      status: 'review',
      source: ai?.reason ?? 'ai_unavailable',
      detectedRuleIds: [],
    };
  }

  const score = clampScore(ai.score);
  if (score === null) {
    return { riskScore: REVIEW_FALLBACK_SCORE, status: 'review', source: 'ai_invalid', detectedRuleIds: [] };
  }

  return { riskScore: score, status: statusForScore(score), source: 'ai', detectedRuleIds: [] };
}