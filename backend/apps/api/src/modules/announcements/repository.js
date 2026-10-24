const COLUMNS =
  'id, title, content, importance, always_publish, published_at, expires_at, created_at, updated_at';

export async function selectPublic(db) {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM announcements
      WHERE always_publish OR (published_at <= now() AND expires_at > now())
      ORDER BY CASE importance WHEN 'urgent' THEN 3 WHEN 'important' THEN 2 ELSE 1 END DESC,
               created_at DESC`
  );
  return rows;
}

export async function selectAll(db, limit) {
  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM announcements ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function selectById(db, id) {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM announcements WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export async function insertAnnouncement(db, a) {
  const { rows } = await db.query(
    `INSERT INTO announcements (title, content, importance, always_publish, published_at, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${COLUMNS}`,
    [a.title, a.content, a.importance, a.alwaysPublish, a.publishedAt, a.expiresAt]
  );
  return rows[0];
}

export async function updateAnnouncement(db, id, a) {
  const { rows } = await db.query(
    `UPDATE announcements
        SET title = $2, content = $3, importance = $4, always_publish = $5,
            published_at = $6, expires_at = $7, updated_at = now()
      WHERE id = $1
      RETURNING ${COLUMNS}`,
    [id, a.title, a.content, a.importance, a.alwaysPublish, a.publishedAt, a.expiresAt]
  );
  return rows[0] ?? null;
}

export async function deleteAnnouncement(db, id) {
  const { rows } = await db.query('DELETE FROM announcements WHERE id = $1 RETURNING id', [id]);
  return rows[0] ?? null;
}