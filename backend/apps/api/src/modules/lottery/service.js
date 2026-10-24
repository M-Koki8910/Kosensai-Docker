import { getPool } from '../../db/instance.js';
import { withTransaction } from '../../db/index.js';
import { LOG_TYPES } from '../../lib/log-types.js';
import { writeLog } from '../logs/index.js';
import { getStampLocations } from '../stamps/index.js';
import { calculateWeight } from './weight-policy.js';
import * as repo from './repository.js';

// 既定では 1 イベント 1 口（仕様の既定値）
const DEFAULT_EVENT_WEIGHT = 1;

const toEntry = (row) => ({
  lottery_number: row.lottery_number,
  weight: row.weight,
  created_at: row.created_at,
});

export async function enterLottery(visitorKey) {
  const result = await withTransaction(getPool(), async (client) => {
    const existing = await repo.selectEntry(client, visitorKey);
    if (existing) {
      return { existing: true, row: existing };
    }

    const weight = calculateWeight({
      acquiredCount: await repo.selectAcquiredCount(client, visitorKey),
      totalStamps: getStampLocations().length,
      eventWeightSum: await repo.selectEventWeightSum(client, visitorKey),
    });

    const inserted = await repo.insertEntry(client, visitorKey, weight);
    if (inserted) {
      return { existing: false, row: inserted };
    }

    // 同時リクエストで先に挿入された場合は、その結果を返す
    return { existing: true, row: await repo.selectEntry(client, visitorKey) };
  });

  if (!result.existing) {
    await writeLog(LOG_TYPES.LOTTERY_ENTRY, {
      visitorKey,
      detail: { lottery_number: result.row.lottery_number, weight: result.row.weight },
    });
  }

  return { existing: result.existing, entry: toEntry(result.row) };
}

export async function getMyEntry(visitorKey) {
  const row = await repo.selectEntry(getPool(), visitorKey);
  return row ? toEntry(row) : null;
}

export async function joinEvent(visitorKey, eventId) {
  const row = await repo.insertEventParticipation(getPool(), visitorKey, eventId, DEFAULT_EVENT_WEIGHT);
  if (!row) {
    return { existing: true };
  }

  await writeLog(LOG_TYPES.EVENT_PARTICIPATION, { visitorKey, detail: { event_id: eventId } });
  return { existing: false };
}

export async function listLottery(limit) {
  const db = getPool();
  const [totals, entries] = await Promise.all([
    repo.selectEntryTotals(db),
    repo.selectEntries(db, limit),
  ]);
  return { count: totals.count, total_weight: totals.total_weight, entries };
}

export async function listEventParticipations(limit) {
  return { participations: await repo.selectEventParticipations(getPool(), limit) };
}