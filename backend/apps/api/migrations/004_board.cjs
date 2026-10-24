exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE posts (
      id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      content     text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 500),
      status      text NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending', 'published', 'review', 'rejected', 'hidden')),
      risk_score  smallint NOT NULL DEFAULT 0 CHECK (risk_score BETWEEN 0 AND 100),
      created_at  timestamptz NOT NULL DEFAULT now(),
      updated_at  timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX posts_status_created ON posts (status, created_at);

    CREATE TABLE post_reactions (
      post_id        bigint NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      visitor_key    char(64) NOT NULL REFERENCES visitors(visitor_key),
      reaction_type  text NOT NULL CHECK (reaction_type IN ('thumbs_up', 'heart')),
      created_at     timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (post_id, visitor_key, reaction_type)
    );

    CREATE TABLE post_aggregations (
      id                      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      representative_post_id  bigint NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      aggregated_post_ids     bigint[] NOT NULL,
      count                   int NOT NULL DEFAULT 0,
      similarity_score        real NOT NULL DEFAULT 0,
      created_at              timestamptz NOT NULL DEFAULT now()
    );

    -- 投稿を削除しても、審査の記録は残す
    CREATE TABLE moderation_logs (
      id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      post_id     bigint REFERENCES posts(id) ON DELETE SET NULL,
      actor       text NOT NULL CHECK (actor IN ('admin', 'auto')),
      action      text NOT NULL,
      old_status  text,
      new_status  text,
      reason      text,
      created_at  timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX moderation_logs_post ON moderation_logs (post_id, created_at DESC);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS moderation_logs;
    DROP TABLE IF EXISTS post_aggregations;
    DROP TABLE IF EXISTS post_reactions;
    DROP TABLE IF EXISTS posts;
  `);
};