// 操作ログの種類。スタンプの記録は stamp_events にのみ残すため、ここには含めない。
export const LOG_TYPES = Object.freeze({
  VISITOR_CREATED: 'visitor_created',
  LOTTERY_ENTRY: 'lottery_entry',
  EVENT_PARTICIPATION: 'event_participation',
  POST_CREATED: 'post_created',
  POST_JUDGED: 'post_judged',
  POST_STATUS_CHANGED: 'post_status_changed',
  POST_DELETED: 'post_deleted',
  ANNOUNCEMENT_CHANGED: 'announcement_changed',
  NG_RULE_CHANGED: 'ng_rule_changed',
  PUBLISH_CHANGED: 'publish_changed',
  STAMP_EXPORT: 'stamp_export',
});