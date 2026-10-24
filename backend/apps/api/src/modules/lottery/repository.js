// lottery_entries と event_participations の読み書き（追記専用）

export async function selectAcquiredCount(db, visitorKey) {
  const { rows } = await db.query(
    `SELECT COUNT(*)::int AS n FROM stamp_events
      WHERE visitor_key = $1 AND action = 'acquire' AND result = 'success'`,
    [visitorKey]
  );
  return rows[0].n;
}

export async function selectEventWeightSum(db, visitorKey) {
  const { rows } = await db.query(
    'SELECT COALESCE(SUM(weight), 0) AS total FROM event_participations WHERE visitor_key = $1',
    [visitorKey]
  );
  return Number(rows[0].total);
}

export async function selectEntry(db, visitorKey) {
  const { rows } = await db.query(
    'SELECT lottery_number, weight, created_at FROM lottery_entries WHERE visitor_key = $1',
    [visitorKey]
  );
  return rows[0] ?? null;
}

/** 初回のエントリーだけ挿入する。既にあれば null */
export async function insertEntry(db, visitorKey, weight) {
  const { rows } = await db.query(
    `INSERT INTO lottery_entries (visitor_key, weight) VALUES ($1, $2)
     ON CONFLICT (visitor_key) DO NOTHING
     RETURNING lottery_number, weight, created_at`,
    [visitorKey, weight]
  );
  return rows[0] ?? null;
}

export async function insertEventParticipation(db, visitorKey, eventId, weight) {
  const { rows } = await db.query(
    `INSERT INTO event_participations (visitor_key, event_id, weight) VALUES ($1, $2, $3)
     ON CONFLICT (visitor_key, event_id) DO NOTHING
     RETURNING event_id`,
    [visitorKey, eventId, weight]
  );
  return rows[0] ?? null;
}

export async function selectEntryTotals(db) {
  const { rows } = await db.query(
    'SELECT COUNT(*)::int AS count, COALESCE(SUM(weight), 0) AS total_weight FROM lottery_entries'
  );
  return rows[0];
}

export async function selectEntries(db, limit) {
  const { rows } = await db.query(
    `SELECT lottery_number, visitor_key, weight, created_at
       FROM lottery_entries ORDER BY id DESC LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function selectEventParticipations(db, limit) {
  const { rows } = await db.query(
    `SELECT visitor_key, event_id, weight, created_at
       FROM event_participations ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
  return rows;
}