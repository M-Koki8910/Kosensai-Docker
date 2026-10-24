exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE ng_rules (
      id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      pattern      text NOT NULL UNIQUE CHECK (char_length(pattern) <= 500),
      is_regex     boolean NOT NULL DEFAULT false,
      risk_score   smallint NOT NULL CHECK (risk_score BETWEEN 0 AND 100),
      enabled      boolean NOT NULL DEFAULT true,
      description  text,
      created_at   timestamptz NOT NULL DEFAULT now()
    );
  `);
};

exports.down = (pgm) => {
  pgm.sql('DROP TABLE IF EXISTS ng_rules;');
};