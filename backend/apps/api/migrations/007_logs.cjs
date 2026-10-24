exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE logs (
      id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      type         text NOT NULL CHECK (char_length(type) <= 64),
      visitor_key  char(64),
      detail       jsonb,
      created_at   timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX logs_created ON logs (created_at);
    CREATE INDEX logs_type_created ON logs (type, created_at);
  `);
};

exports.down = (pgm) => {
  pgm.sql('DROP TABLE IF EXISTS logs;');
};