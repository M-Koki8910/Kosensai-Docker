const SEED_RULES = [
  { pattern: 'https?://[^\\s]+', riskScore: 30, description: 'URL' },
  { pattern: '[\\w\\.-]+@[\\w\\.-]+\\.\\w+', riskScore: 25, description: 'Email address' },
  { pattern: '\\d{3}[-.]?\\d{3,4}[-.]?\\d{4}', riskScore: 20, description: 'Phone number' },
  { pattern: '@[\\w]+', riskScore: 15, description: 'SNS mention' },
];

// SQL の文字列にする（単一引用符は含まれないため、エスケープは不要）
const quote = (value) => `'${value}'`;

exports.up = (pgm) => {
  const values = SEED_RULES
    .map((rule) => `(${quote(rule.pattern)}, true, ${rule.riskScore}, true, ${quote(rule.description)})`)
    .join(',\n      ');

  pgm.sql(`
    INSERT INTO ng_rules (pattern, is_regex, risk_score, enabled, description)
    VALUES
      ${values}
    ON CONFLICT (pattern) DO NOTHING;
  `);
};

exports.down = (pgm) => {
  // 既定ルールのみを削除する（管理者が追加したルールには触れない）
  const patterns = SEED_RULES.map((rule) => quote(rule.pattern)).join(', ');
  pgm.sql(`DELETE FROM ng_rules WHERE pattern IN (${patterns});`);
};