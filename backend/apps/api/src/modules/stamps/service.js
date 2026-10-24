import { getPool } from '../../db/instance.js';
import { withTransaction } from '../../db/index.js';
import { BadRequestError, NotFoundError } from '../../lib/errors.js';
import { LOG_TYPES } from '../../lib/log-types.js';
import { parseJst, formatJst } from '../../lib/time.js';
import { toCsv } from '../../lib/csv.js';
import { writeLog } from '../logs/index.js';
import { saveSurveyAnswers } from '../visitors/index.js';
import { CODE_PATTERN } from './schema.js';
import { getStampLocations, findStampLocation } from './venues.js';
import * as repo from './repository.js';

const CSV_HEADERS = [
  'occurred_at_jst', 'visitor_key', 'stamp_id', 'stamp_name',
  'action', 'result', 'target_url', 'device', 'source',
];

/**
 * QR の読み取り。scan は必ず 1 件、有効な地点なら acquire も 1 件記録する。
 * client_nonce は scan の行にだけ入れる（同じ読み取りの他の行と衝突しないため）。
 */
export async function recordScan({ visitorKey, code, scanSessionId, clientNonce, clientAt, device, requestId }) {
  const match = CODE_PATTERN.exec(code);
  if (!match) {
    throw new BadRequestError('Invalid stamp code', 'INVALID_CODE');
  }

  const location = findStampLocation(match[1]);
  const scanResult = location ? 'success' : 'unknown_location';
  const common = { visitorKey, scanSessionId, clientAt, device, requestId };

  const outcome = await withTransaction(getPool(), async (client) => {
    const scanRow = await repo.insertScanIfNew(client, {
      ...common,
      clientNonce,
      stampId: location?.id ?? null,
      stampName: location?.name ?? null,
      action: 'scan',
      result: scanResult,
    });
    if (!scanRow) {
      return { replayed: true, acquireResult: null };
    }
    if (!location) {
      return { replayed: false, acquireResult: null };
    }

    const row = { ...common, stampId: location.id, stampName: location.name };
    const acquired = await repo.insertAcquireIfNew(client, { ...row, action: 'acquire', result: 'success' });
    if (acquired) {
      return { replayed: false, acquireResult: 'success' };
    }

    await repo.insertEvent(client, { ...row, action: 'acquire', result: 'duplicate' });
    return { replayed: false, acquireResult: 'duplicate' };
  });

  const status = await getStatus(visitorKey);
  return {
    replayed: outcome.replayed,
    scan_result: outcome.replayed ? null : scanResult,
    stamp: location && !outcome.replayed ? { id: location.id, name: location.name } : null,
    acquire_result: outcome.acquireResult,
    acquired_count: status.acquired_count,
    total: status.total,
  };
}

export async function getStatus(visitorKey) {
  const ids = await repo.selectAcquiredStampIds(getPool(), visitorKey);
  return {
    acquired: ids,
    acquired_count: ids.length,
    total: getStampLocations().length,
  };
}

/**
 * 外部リンクへの遷移。遷移先はマスターから決める（クライアントの値は使わない）。
 * 記録に失敗しても遷移は止めない。
 */
export async function recordOpenLink({ visitorKey, stampId, device, requestId }) {
  const location = findStampLocation(stampId);
  if (!location) {
    throw new NotFoundError('Unknown stamp location', 'UNKNOWN_LOCATION');
  }

  try {
    await repo.insertEvent(getPool(), {
      visitorKey,
      stampId: location.id,
      stampName: location.name,
      action: 'open_link',
      result: 'success',
      targetUrl: location.href,
      device,
      requestId,
    });
  } catch (error) {
    console.error('[stamps] open_link record failed:', error.code ?? error.message);
  }

  return location.href;
}

export async function recordSurvey({ visitorKey, answers, device, requestId }) {
  await withTransaction(getPool(), async (client) => {
    await saveSurveyAnswers(client, visitorKey, answers);
    await repo.insertEvent(client, {
      visitorKey,
      action: 'survey',
      result: 'success',
      device,
      requestId,
    });
  });
}

// ---- 管理 ----

function normalizeFilter(raw) {
  const from = raw.from ? parseJst(raw.from) : null;
  const to = raw.to ? parseJst(raw.to) : null;
  if (raw.from && !from) throw new BadRequestError('Invalid from', 'INVALID_RANGE');
  if (raw.to && !to) throw new BadRequestError('Invalid to', 'INVALID_RANGE');

  return {
    from,
    to,
    stampId: raw.stamp_id,
    action: raw.action,
    result: raw.result,
    visitorKey: raw.visitor_key,
    beforeId: raw.before_id,
    limit: raw.limit,
  };
}

export async function listEvents(raw) {
  return repo.selectEvents(getPool(), normalizeFilter(raw));
}

export async function getEvent(id) {
  const row = await repo.selectEventById(getPool(), id);
  if (!row) throw new NotFoundError('Event not found', 'NOT_FOUND');
  return row;
}

export async function getTimeline(visitorKey) {
  return repo.selectTimeline(getPool(), visitorKey);
}

export async function getSummary() {
  return repo.selectSummary(getPool());
}

export async function exportCsv(raw) {
  const rows = await repo.selectEventsForExport(getPool(), normalizeFilter(raw));

  await writeLog(LOG_TYPES.STAMP_EXPORT, {
    detail: { count: rows.length, from: raw.from ?? null, to: raw.to ?? null },
  });

  return toCsv(
    CSV_HEADERS,
    rows.map((row) => ({ ...row, occurred_at_jst: formatJst(row.occurred_at) }))
  );
}