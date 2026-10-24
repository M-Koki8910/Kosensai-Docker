// 抽選の重み計算（純粋関数。DB を使わない）
const SCALE = 10_000;

/**
 * 重み = 1 + (取得数 / 地点総数) × 2 + イベント参加の重み合計
 * 小数点以下 4 桁に丸める（numeric(10,4) と一致させる）。
 */
export function calculateWeight({ acquiredCount, totalStamps, eventWeightSum }) {
  const stampPart = totalStamps > 0 ? (acquiredCount / totalStamps) * 2 : 0;
  return Math.round((1 + stampPart + eventWeightSum) * SCALE) / SCALE;
}