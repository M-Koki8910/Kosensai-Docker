import { getPool } from '../../db/instance.js';
import { BadRequestError, NotFoundError } from '../../lib/errors.js';
import { LOG_TYPES } from '../../lib/log-types.js';
import { parseJst } from '../../lib/time.js';
import { writeLog } from '../logs/index.js';
import * as repo from './repository.js';

const toIso = (value) => (value instanceof Date ? value.toISOString() : null);

const serialize = (row) => ({
  id: row.id,
  title: row.title,
  content: row.content,
  importance: row.importance,
  always_publish: row.always_publish,
  published_at: toIso(row.published_at),
  expires_at: toIso(row.expires_at),
  created_at: toIso(row.created_at),
  updated_at: toIso(row.updated_at),
});

function parseRequiredJst(value, name) {
  const date = parseJst(value);
  if (!date) {
    throw new BadRequestError(`Invalid ${name}`, 'INVALID_PERIOD');
  }
  return date;
}

/**
 * 掲示期間を決める。
 * current は更新時の既存値（作成時は null）。入力に無い項目は既存値を使う。
 */
function resolvePeriod(input, current) {
  const alwaysPublish = input.always_publish ?? current?.always_publish ?? false;
  if (alwaysPublish) {
    return { alwaysPublish: true, publishedAt: null, expiresAt: null };
  }

  const publishedAt = input.published_at !== undefined
    ? parseRequiredJst(input.published_at, 'published_at')
    : current?.published_at;
  const expiresAt = input.expires_at !== undefined
    ? parseRequiredJst(input.expires_at, 'expires_at')
    : current?.expires_at;

  if (!publishedAt || !expiresAt) {
    throw new BadRequestError('Publication period is required', 'INVALID_PERIOD');
  }
  if (expiresAt <= publishedAt) {
    throw new BadRequestError('Expiry must be after publication', 'INVALID_PERIOD');
  }
  return { alwaysPublish: false, publishedAt, expiresAt };
}

export async function listPublic() {
  const rows = await repo.selectPublic(getPool());
  return rows.map(serialize);
}

export async function listAll(limit) {
  const rows = await repo.selectAll(getPool(), limit);
  return rows.map(serialize);
}

export async function createAnnouncement(input) {
  const period = resolvePeriod(input, null);
  const row = await repo.insertAnnouncement(getPool(), {
    title: input.title,
    content: input.content,
    importance: input.importance,
    ...period,
  });
  await writeLog(LOG_TYPES.ANNOUNCEMENT_CHANGED, {
    detail: { announcement_id: row.id, action: 'create' },
  });
  return serialize(row);
}

export async function updateAnnouncement(id, patch) {
  const db = getPool();
  const current = await repo.selectById(db, id);
  if (!current) {
    throw new NotFoundError('Announcement not found', 'NOT_FOUND');
  }

  const period = resolvePeriod(patch, current);
  const row = await repo.updateAnnouncement(db, id, {
    title: patch.title ?? current.title,
    content: patch.content ?? current.content,
    importance: patch.importance ?? current.importance,
    ...period,
  });

  await writeLog(LOG_TYPES.ANNOUNCEMENT_CHANGED, {
    detail: { announcement_id: id, action: 'update' },
  });
  return serialize(row);
}

export async function deleteAnnouncement(id) {
  const row = await repo.deleteAnnouncement(getPool(), id);
  if (!row) {
    throw new NotFoundError('Announcement not found', 'NOT_FOUND');
  }
  await writeLog(LOG_TYPES.ANNOUNCEMENT_CHANGED, {
    detail: { announcement_id: id, action: 'delete' },
  });
}