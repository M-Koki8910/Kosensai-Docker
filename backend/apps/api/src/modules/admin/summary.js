// ダッシュボード用の集計。読み取り専用。
// 集計のため、他モジュールの repository は使わず、テーブルを直接読む。
import { getPool } from '../../db/instance.js';
import { getStampLocations } from '../stamps/index.js';

export async function getSummary() {
  const db = getPool();

  const [visitors, stamps, lottery, posts, announcements] = await Promise.all([
    db.query('SELECT COUNT(*)::int AS n FROM visitors'),
    db.query(
      `SELECT action, result, COUNT(*)::int AS n, COUNT(DISTINCT visitor_key)::int AS visitors
         FROM stamp_events GROUP BY action, result ORDER BY action, result`
    ),
    db.query(
      'SELECT COUNT(*)::int AS count, COALESCE(SUM(weight), 0)::float8 AS total_weight FROM lottery_entries'
    ),
    db.query('SELECT status, COUNT(*)::int AS n FROM posts GROUP BY status'),
    db.query(
      `SELECT COUNT(*)::int AS n FROM announcements
        WHERE always_publish OR (published_at <= now() AND expires_at > now())`
    ),
  ]);

  return {
    visitors: visitors.rows[0].n,
    stamp_locations: getStampLocations().length,
    stamp_events: stamps.rows.map((row) => ({
      action: row.action,
      result: row.result,
      events: row.n,
      visitors: row.visitors,
    })),
    lottery: {
      entries: lottery.rows[0].count,
      total_weight: lottery.rows[0].total_weight,
    },
    posts: Object.fromEntries(posts.rows.map((row) => [row.status, row.n])),
    active_announcements: announcements.rows[0].n,
  };
}