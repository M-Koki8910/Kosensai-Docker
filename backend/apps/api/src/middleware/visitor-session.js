// 公開 API の前段。訪問者 Cookie を確認し、無ければ発行する。
// 以降のハンドラで使えるように、visitorKey・device・requestId を req に載せる。
import crypto from 'node:crypto';
import { VISITOR_COOKIE, parseCookies, setVisitorCookie } from '../lib/cookies.js';
import { isVisitorUuid, toVisitorKey } from '../lib/visitor-key.js';
import { detectDevice } from '../lib/device.js';
import { ensureVisitor } from '../modules/visitors/index.js';

export async function visitorSession(req, res, next) {
  try {
    let visitorUuid = parseCookies(req.headers.cookie)[VISITOR_COOKIE];

    if (!isVisitorUuid(visitorUuid)) {
      visitorUuid = crypto.randomUUID();
      setVisitorCookie(res, visitorUuid, req.secure === true);
    }

    req.visitorKey = toVisitorKey(visitorUuid);
    req.device = detectDevice(req.headers['user-agent']);
    req.requestId = crypto.randomUUID();

    await ensureVisitor(req.visitorKey);
    next();
  } catch (error) {
    next(error);
  }
}