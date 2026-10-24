exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE visitors (
      visitor_key       char(64) PRIMARY KEY
                        CHECK (visitor_key ~ '^[0-9a-f]{64}$'),
      created_at        timestamptz NOT NULL DEFAULT now(),
      last_seen_at      timestamptz NOT NULL DEFAULT now(),
      survey_age        text CHECK (char_length(survey_age) <= 32),
      survey_discovery  text CHECK (char_length(survey_discovery) <= 32),
      survey_area       text CHECK (char_length(survey_area) <= 32)
    );
  `);
};

exports.down = (pgm) => {
  pgm.sql('DROP TABLE IF EXISTS visitors;');
};