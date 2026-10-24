exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE announcements (
      id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      title           text NOT NULL CHECK (char_length(title) <= 200),
      content         text NOT NULL,
      importance      text NOT NULL DEFAULT 'normal'
                      CHECK (importance IN ('normal', 'important', 'urgent')),
      always_publish  boolean NOT NULL DEFAULT false,
      published_at    timestamptz,
      expires_at      timestamptz,
      created_at      timestamptz NOT NULL DEFAULT now(),
      updated_at      timestamptz NOT NULL DEFAULT now(),
      CHECK (always_publish OR (published_at IS NOT NULL AND expires_at > published_at))
    );
    CREATE INDEX announcements_period ON announcements (published_at, expires_at);
  `);
};

exports.down = (pgm) => {
  pgm.sql('DROP TABLE IF EXISTS announcements;');
};