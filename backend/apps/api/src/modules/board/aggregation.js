// 類似投稿の集約。文字の 2 文字区切りの Jaccard 類似度で比べる（日本語は単語で区切れないため）。
import * as repo from './repository.js';

export const SIMILARITY_THRESHOLD = 0.75;
const CANDIDATE_LIMIT = 50;

export function bigrams(text) {
  const compact = text.replace(/\s+/g, '').toLowerCase();
  const set = new Set();
  if (compact.length === 0) return set;
  if (compact.length === 1) {
    set.add(compact);
    return set;
  }
  for (let i = 0; i < compact.length - 1; i += 1) {
    set.add(compact.slice(i, i + 2));
  }
  return set;
}

export function similarity(a, b) {
  const setA = bigrams(a);
  const setB = bigrams(b);
  if (setA.size === 0 && setB.size === 0) return 0;

  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  return intersection / (setA.size + setB.size - intersection);
}

/**
 * 公開された投稿を、直近 1 時間の公開投稿と比べる。
 * 閾値以上の既存投稿があれば、既存側を代表として記録する。
 */
export async function aggregateAfterPublish(db, { postId, content }) {
  const candidates = await repo.selectRecentPublishedBefore(db, { postId, limit: CANDIDATE_LIMIT });

  for (const candidate of candidates) {
    const score = similarity(content, candidate.content);
    if (score >= SIMILARITY_THRESHOLD) {
      await repo.insertAggregation(db, {
        representativeId: candidate.id,
        aggregatedId: postId,
        similarity: score,
      });
      return true;
    }
  }
  return false;
}