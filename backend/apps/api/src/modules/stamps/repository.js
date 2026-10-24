// stamp_events の読み書き。追記専用のため UPDATE と DELETE は書かない。
const INSERT_COLUMNS =
  'visitor_key, stamp_id, stamp_name, action, result, target_url, device, ' +
  'scan_session_id, client_nonce, client_at, request_id, detail';
const INSERT_VALUES = '$1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12';

function toParams(e) {
  return [
    e.visitorKey,
    e.stampId ?? null,
    e.stampName ?? null,
    e.action,
    e.result,
    e.targetUrl ?? null,
    e.device ?? 'unknown',
    e.scanSessionId ?? null,
    e.clientNonce ?? null,
    e.clientAt ?? null,
    e.requestId,
    e.detail ? JSON.stringify(e.detail) : null,
  ];
}

export async function insertEvent(db, e) {
  const { rows } = await db.query(
    `INSERT INTO stamp_events (${INSERT_COLUMNS}) VALUES (${INSERT_VALUES}) RETURNING id`,
    toParams(e)
  );
  return rows[0].id;
}

/** 同じ読み取りの再送なら挿入せず null を返す */
export async function insertScanIfNew(db, e) {
  const { rows } = await db.query(
    `INSERT INTO stamp_events (${INSERT_COLUMNS}) VALUES (${INSERT_VALUES})
     ON CONFLICT (visitor_key, client_nonce) WHERE client_nonce IS NOT NULL DO NOTHING
     RETURNING id`,
    toParams(e)
  );
  return rows[0] ?? null;
}

/** 初回の取得だけ挿入する。取得済みなら null を返す */
export async function insertAcquireIfNew(db, e) {
  const { rows } = await db.query(
    `INSERT INTO stamp_events (${INSERT_COLUMNS}) VALUES (${INSERT_VALUES})
     ON CONFLICT (visitor_key, stamp_id) WHERE action = 'acquire' AND result = 'success' DO NOTHING
     RETURNING id`,
    toParams(e)
  );
  return rows[0] ?? null;
}

export async function selectAcquiredStampIds(db, visitorKey) {
  const { rows } = await db.query(
    `SELECT stamp_id FROM stamp_events
      WHERE visitor_key = $1 AND action = 'acquire' AND result = 'success'
      ORDER BY occurred_at`,
    [visitorKey]
  );
  return rows.map((row) => row.stamp_id);
}

// 管理用の絞り込み条件を WHERE 句にする
function buildFilter(f) {
  const clauses = [];
  const params = [];
  const add = (sql, value) => {
    params.push(value);
    clauses.push(sql.replace('?', `$${params.length}`));
  };

  if (f.from) add('occurred_at >= ?', f.from);
  if (f.to) add('occurred_at < ?', f.to);
  if (f.stampId) add('stamp_id = ?', f.stampId);
  if (f.action) add('action = ?', f.action);
  if (f.result) add('result = ?', f.result);
  if (f.visitorKey) add('visitor_key = ?', f.visitorKey);
  if (f.beforeId) add('id < ?', f.beforeId);

  return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
}

export async function selectEvents(db, f) {
  const { where, params } = buildFilter(f);
  params.push(f.limit);
  const { rows } = await db.query(
    `SELECT id, occurred_at, client_at, visitor_key, stamp_id, stamp_name,
            action, result, target_url, device, source
       FROM stamp_events ${where}
      ORDER BY id DESC
      LIMIT $${params.length}`,
    params
  );
  return rows;
}

export async function selectEventsForExport(db, f) {
  const { where, params } = buildFilter(f);
  const { rows } = await db.query(
    `SELECT occurred_at, visitor_key, stamp_id, stamp_name, action, result,
            target_url, device, source
       FROM stamp_events ${where}
      ORDER BY id`,
    params
  );
  return rows;
}

export async function selectEventById(db, id) {
  const { rows } = await db.query('SELECT * FROM stamp_events WHERE id = $1', [id]);
  return rows[0] ?? null;
}

export async function selectTimeline(db, visitorKey) {
  const { rows } = await db.query(
    `SELECT id, occurred_at, stamp_id, stamp_name, action, result, target_url, device
       FROM stamp_events
      WHERE visitor_key = $1
      ORDER BY id DESC
      LIMIT 1000`,
    [visitorKey]
  );
  return rows;
}

export async function selectSummary(db) {
  const { rows } = await db.query(
    `SELECT stamp_id, action, result,
            COUNT(*)::int AS events,
            COUNT(DISTINCT visitor_key)::int AS visitors
       FROM stamp_events
      GROUP BY stamp_id, action, result
      ORDER BY stamp_id, action, result`
  );
  return rows;
}