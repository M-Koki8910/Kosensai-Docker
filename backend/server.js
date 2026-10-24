// 起動・終了処理。設定の検証、地点マスター、DB 接続、自動審査タイマーを扱う。
import { createServer } from 'node:http';
import { createApp } from './apps/api/src/app.js';
import { getPool } from './apps/api/src/db/instance.js';
import { pingDb, closePool } from './apps/api/src/db/index.js';
import { loadStampLocations } from './apps/api/src/modules/stamps/index.js';
import { startJudgeScheduler } from './apps/api/src/modules/board/index.js';

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';

function assertConfig() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required');
  }
  if ((process.env.VISITOR_KEY_SECRET ?? '').length < 32) {
    throw new Error('VISITOR_KEY_SECRET must be set (32 characters or more)');
  }
}

async function main() {
  assertConfig();
  loadStampLocations(); // 地点マスターの不備は起動時に検出する

  const pool = getPool();
  await pingDb(pool);

  const stopJudge = startJudgeScheduler({
    intervalMs: Number(process.env.JUDGE_INTERVAL_MS) || 30_000,
  });

  const server = createServer(createApp());
  server.listen(PORT, HOST, () => {
    console.log(`Server running at http://${HOST}:${PORT}/`);
  });

  let shuttingDown = false;

  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} を受け取りました。終了処理を行います。`);

    stopJudge();
    server.close(async () => {
      await closePool(pool);
      process.exit(0);
    });

    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((error) => {
  console.error('[startup]', error.message);
  process.exit(1);
});