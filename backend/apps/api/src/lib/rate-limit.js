// キー（訪問者など）ごとの固定窓レート制限。プロセス内のみで動く（単一プロセス前提）。
export function createKeyedLimiter({ windowMs, max }) {
  const windows = new Map();

  return function allow(key) {
    const now = Date.now();

    if (windows.size > 10_000) {
      for (const [k, w] of windows) {
        if (now - w.start >= windowMs) windows.delete(k);
      }
    }

    const current = windows.get(key);
    if (!current || now - current.start >= windowMs) {
      windows.set(key, { start: now, count: 1 });
      return true;
    }

    current.count += 1;
    return current.count <= max;
  };
}