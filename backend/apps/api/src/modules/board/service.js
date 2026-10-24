import { getPool } from '../../db/instance.js';
import { withTransaction } from '../../db/index.js';
import { BadRequestError, NotFoundError } from '../../lib/errors.js';
import { LOG_TYPES } from '../../lib/log-types.js';
import { cleanText, codePointLength } from '../../lib/text.js';
import { writeLog } from '../logs/index.js';
import { judgeContent, recordModerationLog } from '../moderation/index.js';
import { aggregateAfterPublish } from './aggregation.js';
import * as repo from './repository.js';

const MAX_LENGTH = 500;

const MESSAGES = {
  published: '投稿を受け付けました',
  review: '投稿は要確認として保留されました',
  rejected: '投稿は拒否されました',
};

const toIso = (value) => (value instanceof Date ? value.toISOString() : null);

/**
 * 判定結果を投稿に反映する。status が pending のときだけ更新する。
 * 管理者が先に変更していた場合は null を返す。
 */
async function settleJudgement(postId, judgement) {
  return withTransaction(getPool(), async (client) => {
    const row = await repo.settlePendingPost(client, {
      id: postId,
      status: judgement.status,
      riskScore: judgement.riskScore,
    });
    if (!row) return null;

    await recordModerationLog(client, {
      postId,
      actor: 'auto',
      action: 'auto_judge',
      oldStatus: 'pending',
      newStatus: judgement.status,
      reason: judgement.source,
    });
    return row;
  });
}

async function tryAggregate(postId, content) {
  try {
    await aggregateAfterPublish(getPool(), { postId, content });
  } catch (error) {
    // 集約は補助的な機能のため、失敗しても投稿は成立させる
    console.error('[board] aggregation failed:', error.code ?? error.message);
  }
}

export async function createPost({ visitorKey, content }) {
  const text = cleanText(content);
  if (!text) {
    throw new BadRequestError('Content is required', 'EMPTY_CONTENT');
  }
  if (codePointLength(text) > MAX_LENGTH) {
    throw new BadRequestError(`Content is too long (max ${MAX_LENGTH} chars)`, 'TOO_LONG');
  }

  const db = getPool();
  // 先に pending で保存する。判定中に落ちても、自動審査タイマーが拾う
  const created = await repo.insertPendingPost(db, text);

  const judgement = await judgeContent(text);
  const settled = await settleJudgement(created.id, judgement);
  const current = settled ?? (await repo.selectPostStatus(db, created.id));
  const status = current.status;

  await writeLog(LOG_TYPES.POST_CREATED, {
    visitorKey,
    detail: {
      post_id: created.id,
      status,
      source: settled ? judgement.source : 'changed_by_admin',
    },
  });

  if (status === 'published') {
    await tryAggregate(created.id, text);
  }

  return {
    postId: created.id,
    status,
    message: MESSAGES[status] ?? MESSAGES.published,
  };
}

/** 審査が未完了の投稿を判定する（自動審査タイマーから呼ぶ）。反映できた件数を返す */
export async function judgePendingPosts(limit = 50) {
  const batch = await repo.selectPendingBatch(getPool(), limit);
  let settledCount = 0;

  for (const post of batch) {
    try {
      const judgement = await judgeContent(post.content);
      const settled = await settleJudgement(post.id, judgement);
      if (!settled) continue;

      settledCount += 1;
      await writeLog(LOG_TYPES.POST_JUDGED, {
        detail: {
          post_id: post.id,
          old_status: 'pending',
          new_status: judgement.status,
          risk_score: judgement.riskScore,
          source: judgement.source,
        },
      });

      if (judgement.status === 'published') {
        await tryAggregate(post.id, post.content);
      }
    } catch (error) {
      // 1 件の失敗で残りを止めない
      console.error('[board] auto-judge failed for post', post.id, error.code ?? error.message);
    }
  }
  return settledCount;
}

const toPublicPost = (row) => ({
  id: row.id,
  content: row.content,
  created_at: toIso(row.created_at),
  thumbs_up: row.thumbs_up,
  heart: row.heart,
  reacted: {
    thumbs_up: row.mine.includes('thumbs_up'),
    heart: row.mine.includes('heart'),
  },
});

export async function listPublicPosts({ visitorKey, search, beforeId, limit }) {
  const term = search ? cleanText(search) : undefined;
  const rows = await repo.selectPublicPosts(getPool(), {
    visitorKey,
    search: term || undefined,
    beforeId,
    limit,
  });
  const posts = rows.map(toPublicPost);
  return { posts, next_before_id: posts.at(-1)?.id ?? null };
}

export async function toggleReaction({ visitorKey, postId, reactionType }) {
  const db = getPool();
  const post = await repo.selectPostStatus(db, postId);
  if (!post || post.status !== 'published') {
    throw new NotFoundError('Post not found', 'NOT_FOUND');
  }

  const reacted = await withTransaction(db, (client) =>
    repo.toggleReaction(client, { postId, visitorKey, reactionType })
  );
  const counts = await repo.selectReactionCounts(db, postId);

  return { reaction_type: reactionType, reacted, ...counts };
}

// ---- 管理 ----

const toAdminPost = (row) => ({
  id: row.id,
  content: row.content,
  status: row.status,
  risk_score: row.risk_score,
  thumbs_up: row.thumbs_up,
  heart: row.heart,
  created_at: toIso(row.created_at),
  updated_at: toIso(row.updated_at),
});

export async function listAdminPosts(query) {
  const term = query.search ? cleanText(query.search) : undefined;
  const rows = await repo.selectAdminPosts(getPool(), {
    status: query.status,
    search: term || undefined,
    beforeId: query.before_id,
    limit: query.limit,
  });
  return rows.map(toAdminPost);
}

export async function changePostStatus(postId, { status, reason }) {
  const result = await withTransaction(getPool(), async (client) => {
    const current = await repo.selectPostForUpdate(client, postId);
    if (!current) {
      throw new NotFoundError('Post not found', 'NOT_FOUND');
    }
    if (current.status === status) {
      return { changed: false, from: current.status };
    }

    await repo.updatePostStatus(client, postId, status);
    await recordModerationLog(client, {
      postId,
      actor: 'admin',
      action: 'status_change',
      oldStatus: current.status,
      newStatus: status,
      reason: reason ?? null,
    });
    return { changed: true, from: current.status };
  });

  if (result.changed) {
    await writeLog(LOG_TYPES.POST_STATUS_CHANGED, {
      detail: { post_id: postId, old_status: result.from, new_status: status },
    });
  }
  return { postId, status, changed: result.changed };
}

export async function deletePost(postId) {
  const row = await repo.deletePost(getPool(), postId);
  if (!row) {
    throw new NotFoundError('Post not found', 'NOT_FOUND');
  }
  // 審査ログは残り、post_id だけが NULL になる。消した事実はここに残す
  await writeLog(LOG_TYPES.POST_DELETED, {
    detail: { post_id: postId, last_status: row.status },
  });
}

export async function listAggregations(limit) {
  const rows = await repo.selectAggregations(getPool(), limit);
  return rows.map((row) => ({
    id: row.id,
    representative_post_id: Number(row.representative_post_id),
    aggregated_post_ids: row.aggregated_post_ids.map(Number),
    count: row.count,
    similarity_score: row.similarity_score,
    created_at: toIso(row.created_at),
  }));
}