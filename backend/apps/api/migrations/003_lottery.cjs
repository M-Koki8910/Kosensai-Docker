exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE lottery_entries (
      id              int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      lottery_number  text GENERATED ALWAYS AS (lpad(id::text, 4, '0')) STORED UNIQUE,
      visitor_key     char(64) NOT NULL UNIQUE REFERENCES visitors(visitor_key),
      weight          numeric(10, 4) NOT NULL CHECK (weight > 0),
      created_at      timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE event_participations (
      visitor_key  char(64) NOT NULL REFERENCES visitors(visitor_key),
      event_id     text NOT NULL CHECK (char_length(event_id) <= 64),
      weight       numeric(10, 4) NOT NULL DEFAULT 1 CHECK (weight > 0),
      created_at   timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (visitor_key, event_id)
    );
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS event_participations;
    DROP TABLE IF EXISTS lottery_entries;
  `);
};