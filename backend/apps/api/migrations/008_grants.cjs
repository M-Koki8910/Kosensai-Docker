const APP_ROLE = 'kosensai_app';

exports.up = (pgm) => {
  pgm.sql(`
    -- 訪問者：発行と参照。アンケートと最終アクセスの列だけ更新できる
    GRANT SELECT, INSERT ON visitors TO ${APP_ROLE};
    GRANT UPDATE (survey_age, survey_discovery, survey_area, last_seen_at) ON visitors TO ${APP_ROLE};

    -- 追記専用：INSERT と SELECT のみ
    GRANT SELECT, INSERT ON stamp_events TO ${APP_ROLE};
    GRANT SELECT, INSERT ON lottery_entries TO ${APP_ROLE};
    GRANT SELECT, INSERT ON event_participations TO ${APP_ROLE};
    GRANT SELECT, INSERT ON moderation_logs TO ${APP_ROLE};
    GRANT SELECT, INSERT ON logs TO ${APP_ROLE};

    -- 掲示板：状態の更新と物理削除を許可する（管理者の操作）
    GRANT SELECT, INSERT, DELETE ON posts TO ${APP_ROLE};
    GRANT UPDATE (status, risk_score, updated_at) ON posts TO ${APP_ROLE};
    GRANT SELECT, INSERT, DELETE ON post_reactions TO ${APP_ROLE};
    GRANT SELECT, INSERT, UPDATE ON post_aggregations TO ${APP_ROLE};

    -- 管理対象：全操作を許可する
    GRANT SELECT, INSERT, UPDATE, DELETE ON ng_rules TO ${APP_ROLE};
    GRANT SELECT, INSERT, UPDATE, DELETE ON announcements TO ${APP_ROLE};

    -- identity の採番に必要
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${APP_ROLE};

    -- 追記専用の明示（念のため。既定では付与されていない）
    REVOKE UPDATE, DELETE, TRUNCATE ON stamp_events FROM ${APP_ROLE};
    REVOKE UPDATE, DELETE, TRUNCATE ON lottery_entries FROM ${APP_ROLE};
    REVOKE UPDATE, DELETE, TRUNCATE ON moderation_logs FROM ${APP_ROLE};
    REVOKE UPDATE, DELETE, TRUNCATE ON logs FROM ${APP_ROLE};
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    REVOKE ALL ON ALL TABLES IN SCHEMA public FROM ${APP_ROLE};
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM ${APP_ROLE};
  `);
};