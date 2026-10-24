exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE stamp_events (
      id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      occurred_at      timestamptz NOT NULL DEFAULT now(),
      client_at        timestamptz,
      visitor_key      char(64) NOT NULL REFERENCES visitors(visitor_key),
      stamp_id         text,
      stamp_name       text,
      action           text NOT NULL
                       CHECK (action IN ('scan', 'acquire', 'open_link', 'survey')),
      result           text NOT NULL
                       CHECK (result IN ('success', 'duplicate', 'unknown_location')),
      target_url       text CHECK (char_length(target_url) <= 2048),
      device           text NOT NULL DEFAULT 'unknown'
                       CHECK (device IN ('mobile', 'tablet', 'desktop', 'unknown')),
      source           text NOT NULL DEFAULT 'server'
                       CHECK (source IN ('server', 'legacy')),
      scan_session_id  uuid,
      client_nonce     uuid,
      request_id       uuid NOT NULL,
      detail           jsonb
    );

    -- 同じ訪問者が同じ地点を二重に取得しない
    CREATE UNIQUE INDEX stamp_events_acquire_once
      ON stamp_events (visitor_key, stamp_id)
      WHERE action = 'acquire' AND result = 'success';

    -- 同じ読み取りの再送で、二重に記録しない
    CREATE UNIQUE INDEX stamp_events_client_nonce
      ON stamp_events (visitor_key, client_nonce)
      WHERE client_nonce IS NOT NULL;

    CREATE INDEX stamp_events_visitor_time ON stamp_events (visitor_key, occurred_at);
    CREATE INDEX stamp_events_stamp_time   ON stamp_events (stamp_id, occurred_at);
    CREATE INDEX stamp_events_time         ON stamp_events (occurred_at);
  `);
};

exports.down = (pgm) => {
  pgm.sql('DROP TABLE IF EXISTS stamp_events;');
};