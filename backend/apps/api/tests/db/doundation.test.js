import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import crypto from 'node:crypto';
import pg from 'pg';
import { createPool, closePool, withTransaction, isUniqueViolation, mapDbError } from '../../src/db/index.js';

const OWNER_URL = process.env.TEST_DATABASE_URL;
const APP_URL = process.env.TEST_APP_DATABASE_URL;

const KEY_A = 'a'.repeat(64);

describe('DB 基盤（実 DB）', () => {
  let owner;
  let app;

  beforeAll(async () => {
    if (!OWNER_URL || !APP_URL) {
      throw new Error('TEST_DATABASE_URL と TEST_APP_DATABASE_URL を設定してください');
    }
    owner = new pg.Client({ connectionString: OWNER_URL });
    await owner.connect();
    app = createPool({ DATABASE_URL: APP_URL });
  });

  afterAll(async () => {
    await closePool(app);
    await owner.end();
  });

  beforeEach(async () => {
    // テストごとに初期化する（owner で実行）
    await owner.query('TRUNCATE stamp_events, lottery_entries, event_participations, post_reactions, post_aggregations, moderation_logs, posts, logs, visitors RESTART IDENTITY CASCADE');
  });

  it('トランザクションは、例外が出たら全体を巻き戻す', async () => {
    await expect(
      withTransaction(app, async (client) => {
        await client.query('INSERT INTO visitors (visitor_key) VALUES ($1)', [KEY_A]);
        throw new Error('boom');
      })
    ).rejects.toThrow('boom');

    const { rows } = await app.query('SELECT 1 FROM visitors WHERE visitor_key = $1', [KEY_A]);
    expect(rows).toHaveLength(0);
  });

  it('アプリ用ロールは stamp_events を更新できない（追記専用）', async () => {
    await app.query('INSERT INTO visitors (visitor_key) VALUES ($1)', [KEY_A]);
    await app.query(
      `INSERT INTO stamp_events (visitor_key, stamp_id, action, result, request_id)
       VALUES ($1, 'entrance-01', 'scan', 'success', $2)`,
      [KEY_A, crypto.randomUUID()]
    );

    await expect(app.query(`UPDATE stamp_events SET result = 'duplicate'`))
      .rejects.toMatchObject({ code: '42501' });
    await expect(app.query('DELETE FROM stamp_events'))
      .rejects.toMatchObject({ code: '42501' });
  });

  it('同じ訪問者の同じ地点の二重取得は、一意制約で防がれる', async () => {
    await app.query('INSERT INTO visitors (visitor_key) VALUES ($1)', [KEY_A]);

    const acquire = () => app.query(
      `INSERT INTO stamp_events (visitor_key, stamp_id, action, result, request_id)
       VALUES ($1, 'entrance-01', 'acquire', 'success', $2)`,
      [KEY_A, crypto.randomUUID()]
    );

    await acquire();
    const error = await acquire().catch((e) => e);

    expect(isUniqueViolation(error, 'stamp_events_acquire_once')).toBe(true);
  });

  it('CHECK 違反は業務エラーに変換される', async () => {
    const error = await app.query(
      `INSERT INTO visitors (visitor_key) VALUES ('not-a-valid-key')`
    ).catch((e) => e);

    expect(mapDbError(error)).toMatchObject({ status: 400 });
  });

  it('lottery_number は ID から 4 桁で導出される', async () => {
    await app.query('INSERT INTO visitors (visitor_key) VALUES ($1)', [KEY_A]);
    const { rows } = await app.query(
      `INSERT INTO lottery_entries (visitor_key, weight) VALUES ($1, 1) RETURNING lottery_number`,
      [KEY_A]
    );
    expect(rows[0].lottery_number).toMatch(/^\d{4}$/);
  });
});