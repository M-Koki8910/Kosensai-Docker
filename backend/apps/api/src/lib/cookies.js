export const VISITOR_COOKIE = 'visitor_id';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function parseCookies(header = '') {
  return Object.fromEntries(
    header
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf('=');
        if (index === -1) return [part, ''];
        const key = part.slice(0, index).trim();
        const raw = part.slice(index + 1).trim();
        try {
          return [key, decodeURIComponent(raw)];
        } catch {
          return [key, raw];
        }
      })
  );
}

export function setVisitorCookie(res, value, secure) {
  const parts = [
    `${VISITOR_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${ONE_YEAR_SECONDS}`,
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}