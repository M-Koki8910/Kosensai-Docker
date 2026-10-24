// posts、post_reactions の読み書き。
// 審査の反映は「status が pending のとき」だけ行い、管理者の変更を上書きしない。
import { escapeLike } from '../../lib/escape-like.js';

export async function insertPendingPost(db, content) {
  const { rows } = await db.query(
    'INSERT INTO posts (content) VALUES ($1) RETURNING id, status, created_at',
    [content]
  );
  return rows[0];
}

export async function settlePendingPost(db, { id, status, riskScore }) {
  const { rows } = await db.query(
    `UPDATE posts SET status = $2, risk_score = $3, updated_at = now()
      WHERE id = $1 AND status = 'pending'
      RETURNING id, status, risk_score`,
    [id, status, riskScore]
  );
  return rows[0] ?? null;
}

export async function selectPostStatus(db, id) {
  const { rows } = await db.query('SELECT id, status FROM posts WHERE id = $1', [id]);
  return rows[0] ?? null;
}

export async function selectPostForUpdate(db, id) {
  const { rows } = await db.query('SELECT id, status FROM posts WHERE id = $1 FOR UPDATE', [id]);
  return rows[0] ?? null;
}

export async function selectPendingBatch(db, limit) {
  const { rows } = await db.query(
    `SELECT id, content FROM posts
      WHERE status = 'pending'
      ORDER BY created_at ASC, id ASC
      LIMIT $1`,
    [limit]
  );
  return rows;
}

export async function selectPublicPosts(db, { visitorKey, search, beforeId, limit }) {
  const params = [visitorKey];
  const where = ["p.status = 'published'"];
  if (search) { params.push(`%${escapeLike(search)}%`); where.push(`p.content ILIKE $${params.length}`); }
  if (beforeId) { params.push(beforeId); where.push(`p.id < $${params.length}`); }
  params.push(limit);

  const { rows } = await db.query(
    `SELECT p.id, p.content, p.created_at,
            (COUNT(r.post_id) FILTER (WHERE r.reaction_type = 'thumbs_up'))::int AS thumbs_up,
            (COUNT(r.post_id) FILTER (WHERE r.reaction_type = 'heart'))::int AS heart,
            COALESCE(ARRAY_AGG(r.reaction_type) FILTER (WHERE r.visitor_key = $1), '{}') AS mine
       FROM posts p
       LEFT JOIN post_reactions r ON r.post_id = p.id
      WHERE ${where.join(' AND ')}
      GROUP BY p.id
      ORDER BY p.id DESC
      LIMIT $${params.length}`,
    params
  );
  return rows;
}

export async function selectAdminPosts(db, { status, search, beforeId, limit }) {
  const params = [];
  const where = [];
  if (status) { params.push(status); where.push(`p.status = $${params.length}`); }
  if (search) { params.push(`%${escapeLike(search)}%`); where.push(`p.content ILIKE $${params.length}`); }
  if (beforeId) { params.push(beforeId); where.push(`p.id < $${params.length}`); }
  params.push(limit);

  const { rows } = await db.query(
    `SELECT p.id, p.content, p.status, p.risk_score, p.created_at, p.updated_at,
            (COUNT(r.post_id) FILTER (WHERE r.reaction_type = 'thumbs_up'))::int AS thumbs_up,
            (COUNT(r.post_id) FILTER (WHERE r.reaction_type = 'heart'))::int AS heart
       FROM posts p
       LEFT JOIN post_reactions r ON r.post_id = p.id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      GROUP BY p.id
      ORDER BY p.id DESC
      LIMIT $${params.length}`,
    params
  );
  return rows;
}

export async function updatePostStatus(db, id, status) {
  await db.query(
    'UPDATE posts SET status = $2, updated_at = now() WHERE id = $1',
    [id, status]
  );
}

export async function deletePost(db, id) {
  const { rows } = await db.query('DELETE FROM posts WHERE id = $1 RETURNING id, status', [id]);
  return rows[0] ?? null;
}

/** 同じ種類のリアクションがあれば取り消し、なければ追加する。追加されたら true */
export async function toggleReaction(db, { postId, visitorKey, reactionType }) {
  const { rowCount } = await db.query(
    `DELETE FROM post_reactions
      WHERE post_id = $1 AND visitor_key = $2 AND reaction_type = $3`,
    [postId, visitorKey, reactionType]
  );
  if (rowCount > 0) return false;

  await db.query(
    `INSERT INTO post_reactions (post_id, visitor_key, reaction_type)
     VALUES ($1, $2, $3)
     ON CONFLICT DO NOTHING`,
    [postId, visitorKey, reactionType]
  );
  return true;
}

export async function selectReactionCounts(db, postId) {
  const { rows } = await db.query(
    `SELECT (COUNT(*) FILTER (WHERE reaction_type = 'thumbs_up'))::int AS thumbs_up,
            (COUNT(*) FILTER (WHERE reaction_type = 'heart'))::int AS heart
       FROM post_reactions WHERE post_id = $1`,
    [postId]
  );
  return rows[0];
}

export async function selectRecentPublishedBefore(db, { postId, limit }) {
  const { rows } = await db.query(
    `SELECT id, content FROM posts
      WHERE status = 'published'
        AND id < $1
        AND created_at > now() - interval '1 hour'
      ORDER BY id DESC
      LIMIT $2`,
    [postId, limit]
  );
  return rows;
}

export async function insertAggregation(db, { representativeId, aggregatedId, similarity }) {
  await db.query(
    `INSERT INTO post_aggregations (representative_post_id, aggregated_post_ids, count, similarity_score)
     VALUES ($1, ARRAY[$2]::bigint[], 1, $3)`,
    [representativeId, aggregatedId, similarity]
  );
}

export async function selectAggregations(db, limit) {
  const { rows } = await db.query(
    `SELECT id, representative_post_id, aggregated_post_ids, count, similarity_score, created_at
       FROM post_aggregations
      ORDER BY id DESC
      LIMIT $1`,
    [limit]
  );
  return rows;
}