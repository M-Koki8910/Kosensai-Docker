// ng_rules と moderation_logs の読み書き

const RULE_COLUMNS = 'id, pattern, is_regex, risk_score, enabled, description, created_at';

export async function selectEnabledRules(db) {
  const { rows } = await db.query(
    'SELECT id, pattern, is_regex, risk_score, description FROM ng_rules WHERE enabled ORDER BY id'
  );
  return rows;
}

export async function selectRules(db) {
  const { rows } = await db.query(
    `SELECT ${RULE_COLUMNS} FROM ng_rules ORDER BY risk_score DESC, id DESC`
  );
  return rows;
}

export async function selectRule(db, id) {
  const { rows } = await db.query(`SELECT ${RULE_COLUMNS} FROM ng_rules WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export async function insertRule(db, r) {
  const { rows } = await db.query(
    `INSERT INTO ng_rules (pattern, is_regex, risk_score, enabled, description)
     VALUES ($1, $2, $3, $4, $5) RETURNING ${RULE_COLUMNS}`,
    [r.pattern, r.is_regex, r.risk_score, r.enabled, r.description ?? null]
  );
  return rows[0];
}

export async function updateRule(db, id, r) {
  const { rows } = await db.query(
    `UPDATE ng_rules
        SET pattern = $2, is_regex = $3, risk_score = $4, description = $5, enabled = $6
      WHERE id = $1
      RETURNING ${RULE_COLUMNS}`,
    [id, r.pattern, r.is_regex, r.risk_score, r.description ?? null, r.enabled]
  );
  return rows[0] ?? null;
}

export async function deleteRule(db, id) {
  const { rows } = await db.query('DELETE FROM ng_rules WHERE id = $1 RETURNING id', [id]);
  return rows[0] ?? null;
}

export async function toggleRule(db, id) {
  const { rows } = await db.query(
    `UPDATE ng_rules SET enabled = NOT enabled WHERE id = $1 RETURNING ${RULE_COLUMNS}`,
    [id]
  );
  return rows[0] ?? null;
}

export async function insertModerationLog(db, { postId, actor, action, oldStatus = null, newStatus = null, reason = null }) {
  await db.query(
    `INSERT INTO moderation_logs (post_id, actor, action, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [postId, actor, action, oldStatus, newStatus, reason]
  );
}

export async function selectModerationLogs(db, { postId, beforeId, limit }) {
  const params = [];
  const where = [];
  if (postId) { params.push(postId); where.push(`post_id = $${params.length}`); }
  if (beforeId) { params.push(beforeId); where.push(`id < $${params.length}`); }
  params.push(limit);

  const { rows } = await db.query(
    `SELECT id, post_id, actor, action, old_status, new_status, reason, created_at
       FROM moderation_logs
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY id DESC
      LIMIT $${params.length}`,
    params
  );
  return rows;
}