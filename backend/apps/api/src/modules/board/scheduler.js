// 審査が未完了の投稿を定期的に判定する。
// 同じ処理が重なって動かないよう、実行中フラグで守る（単一プロセス前提）。
import { judgePendingPosts } from './service.js';

const BATCH_SIZE = 50;
const DEFAULT_INTERVAL_MS = 30_000;

export function startJudgeScheduler({ intervalMs = DEFAULT_INTERVAL_MS } = {}) {
  let running = false;

  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const settled = await judgePendingPosts(BATCH_SIZE);
      if (settled > 0) {
        console.log(`[auto-judge] ${settled} posts judged`);
      }
    } catch (error) {
      console.error('[auto-judge] failed:', error.code ?? error.message);
    } finally {
      running = false;
    }
  };

  const timer = setInterval(tick, intervalMs);
  return () => clearInterval(timer);
}