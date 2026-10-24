// 端末の種別だけを判定する。User-Agent は保存しない。
export function detectDevice(userAgent = '') {
  if (!userAgent) return 'unknown';
  if (/ipad|tablet|android(?!.*mobile)/i.test(userAgent)) return 'tablet';
  if (/mobi|iphone|android/i.test(userAgent)) return 'mobile';
  return 'desktop';
}