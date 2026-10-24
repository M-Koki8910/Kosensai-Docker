// logs の読み書き。追記専用のため、UPDATE と DELETE は書かない。
export async function insertLog(db, { type, visitorKey, detail }) {
  await db.query(
    'INSERT INTO logs (type, visitor_key, detail) VALUES ($1, $2, $3)',
    [type, visitorKey ?? null, detail ? JSON.stringify(detail) : null]
  );
}

export async function selectLogs(db, { type, from, to, beforeId, limit }) {
  const params = [];
  const where = [];
  if (type) { params.push(type); where.push(`type = $${params.length}`); }
  if (from) { params.push(from); where.push(`created_at >= $${params.length}`); }
  if (to) { params.push(to); where.push(`created_at < $${params.length}`); }
  if (beforeId) { params.push(beforeId); where.push(`id < $${params.length}`); }
  params.push(limit);

  const { rows } = await db.query(
    `SELECT id, type, visitor_key, detail, created_at
       FROM logs
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY id DESC
      LIMIT $${params.length}`,
    params
  );
  return rows;
}