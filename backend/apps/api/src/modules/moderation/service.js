import { getPool } from '../../db/instance.js';
import { isUniqueViolation } from '../../db/index.js';
import { BadRequestError, NotFoundError } from '../../lib/errors.js';
import { LOG_TYPES } from '../../lib/log-types.js';
import { writeLog } from '../logs/index.js';
import { judgeWithAi } from './gemini-client.js';
import { decide } from './decision.js';
import { matchNgRules, validateRulePattern } from './rules.js';
import * as repo from './repository.js';

const toIso = (value) => (value instanceof Date ? value.toISOString() : null);

const toRule = (row) => ({
  id: row.id,
  pattern: row.pattern,
  is_regex: row.is_regex,
  risk_score: row.risk_score,
  enabled: row.enabled,
  description: row.description,
  created_at: toIso(row.created_at),
});

/** 投稿の判定。NG ルールに一致すれば AI は呼ばない */
export async function judgeContent(content, { ai = judgeWithAi } = {}) {
  const rules = await repo.selectEnabledRules(getPool());
  const ngRuleIds = matchNgRules(content, rules);
  if (ngRuleIds.length > 0) {
    return decide({ ngRuleIds, ai: null });
  }
  return decide({ ngRuleIds: [], ai: await ai(content) });
}

/** 審査ログの記録。トランザクションの中で使うため db を受け取る */
export async function recordModerationLog(db, entry) {
  await repo.insertModerationLog(db, entry);
}

/** NG ルールのテスト。本番と同じ判定関数を使う（AI は呼ばない） */
export async function testRules(content) {
  const rules = await repo.selectEnabledRules(getPool());
  const ngRuleIds = matchNgRules(content, rules);
  const decision = decide({ ngRuleIds, ai: null });

  if (ngRuleIds.length === 0) {
    return {
      matched: false,
      status: null,
      risk_score: null,
      matches: [],
      note: 'NG ルールには一致しませんでした。実際の投稿では AI 判定が行われます。',
    };
  }

  return {
    matched: true,
    status: decision.status,
    risk_score: decision.riskScore,
    matches: rules
      .filter((rule) => ngRuleIds.includes(rule.id))
      .map((rule) => ({ id: rule.id, pattern: rule.pattern, is_regex: rule.is_regex, risk_score: rule.risk_score, description: rule.description })),
    note: 'NG ルールに一致したため、投稿は拒否されます。',
  };
}

export async function listRules() {
  const rows = await repo.selectRules(getPool());
  return rows.map(toRule);
}

export async function getRule(id) {
  const row = await repo.selectRule(getPool(), id);
  if (!row) throw new NotFoundError('Rule not found', 'NOT_FOUND');
  return toRule(row);
}

async function withDuplicateCheck(work) {
  try {
    return await work();
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new BadRequestError('Pattern already exists', 'DUPLICATE_PATTERN');
    }
    throw error;
  }
}

export async function createRule(input) {
  validateRulePattern(input.pattern, input.is_regex);
  const row = await withDuplicateCheck(() => repo.insertRule(getPool(), input));
  await writeLog(LOG_TYPES.NG_RULE_CHANGED, { detail: { rule_id: row.id, action: 'create' } });
  return toRule(row);
}

export async function updateRule(id, patch) {
  const db = getPool();
  const current = await repo.selectRule(db, id);
  if (!current) throw new NotFoundError('Rule not found', 'NOT_FOUND');

  const next = {
    pattern: patch.pattern ?? current.pattern,
    is_regex: patch.is_regex ?? current.is_regex,
    risk_score: patch.risk_score ?? current.risk_score,
    description: patch.description !== undefined ? patch.description : current.description,
    enabled: patch.enabled ?? current.enabled,
  };
  validateRulePattern(next.pattern, next.is_regex);

  const row = await withDuplicateCheck(() => repo.updateRule(db, id, next));
  await writeLog(LOG_TYPES.NG_RULE_CHANGED, { detail: { rule_id: id, action: 'update' } });
  return toRule(row);
}

export async function deleteRule(id) {
  const row = await repo.deleteRule(getPool(), id);
  if (!row) throw new NotFoundError('Rule not found', 'NOT_FOUND');
  await writeLog(LOG_TYPES.NG_RULE_CHANGED, { detail: { rule_id: id, action: 'delete' } });
}

export async function toggleRule(id) {
  const row = await repo.toggleRule(getPool(), id);
  if (!row) throw new NotFoundError('Rule not found', 'NOT_FOUND');
  await writeLog(LOG_TYPES.NG_RULE_CHANGED, { detail: { rule_id: id, action: 'toggle', enabled: row.enabled } });
  return toRule(row);
}

export async function listModerationLogs(query) {
  const rows = await repo.selectModerationLogs(getPool(), {
    postId: query.post_id,
    beforeId: query.before_id,
    limit: query.limit,
  });
  return rows.map((row) => ({
    id: row.id,
    post_id: row.post_id,
    actor: row.actor,
    action: row.action,
    old_status: row.old_status,
    new_status: row.new_status,
    reason: row.reason,
    created_at: toIso(row.created_at),
  }));
}