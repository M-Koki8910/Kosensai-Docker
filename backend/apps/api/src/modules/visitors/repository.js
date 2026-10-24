// visitors の読み書き

/**
 * 初回は挿入する。1 時間以上アクセスがなかった場合だけ last_seen_at を更新する。
 * 戻り値の inserted は、この呼び出しで新規作成されたかどうか。
 */
export async function upsertVisitor(db, visitorKey) {
  const { rows } = await db.query(
    `INSERT INTO visitors (visitor_key) VALUES ($1)
     ON CONFLICT (visitor_key) DO UPDATE SET last_seen_at = now()
       WHERE visitors.last_seen_at < now() - interval '1 hour'
     RETURNING (xmax = 0) AS inserted`,
    [visitorKey]
  );
  return { inserted: rows[0]?.inserted === true };
}

export async function updateSurvey(db, visitorKey, { age = null, discovery = null, area = null } = {}) {
  await db.query(
    `UPDATE visitors
        SET survey_age = $2, survey_discovery = $3, survey_area = $4
      WHERE visitor_key = $1`,
    [visitorKey, age, discovery, area]
  );
}

export async function countVisitors(db) {
  const { rows } = await db.query('SELECT COUNT(*)::int AS n FROM visitors');
  return rows[0].n;
}

export async function selectVisitors(db, limit) {
  const { rows } = await db.query(
    `SELECT visitor_key, created_at, last_seen_at, survey_age, survey_discovery, survey_area
       FROM visitors
      ORDER BY last_seen_at DESC
      LIMIT $1`,
    [limit]
  );
  return rows;
}