import { getPool } from '../../db/instance.js';
import { writeLog, LOG_TYPES } from '../logs/index.js';
import * as repo from './repository.js';

export async function ensureVisitor(visitorKey) {
  const { inserted } = await repo.upsertVisitor(getPool(), visitorKey);
  if (inserted) {
    await writeLog(LOG_TYPES.VISITOR_CREATED, { visitorKey });
  }
}

/** アンケートの保存。トランザクションの中から呼ぶため db を受け取る */
export async function saveSurveyAnswers(db, visitorKey, answers) {
  await repo.updateSurvey(db, visitorKey, answers);
}

export async function listVisitors(limit) {
  const db = getPool();
  const [total, visitors] = await Promise.all([
    repo.countVisitors(db),
    repo.selectVisitors(db, limit),
  ]);
  return { total, visitors };
}