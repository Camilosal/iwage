const store = new Map();

export async function redisGet(key) {
  return store.get(key) ?? null;
}

export async function redisSet(key, value) {
  store.set(key, String(value));
}

export async function redisInvalidate(pattern) {
  const escaped = String(pattern).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  const re = new RegExp(`^${escaped}$`);
  let count = 0;
  for (const key of [...store.keys()]) {
    if (re.test(key)) {
      store.delete(key);
      count += 1;
    }
  }
  return count;
}

export async function cacheGet(key) {
  const raw = await redisGet(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function cacheSet(key, data, ttlSeconds = 60) {
  await redisSet(key, JSON.stringify(data), ttlSeconds);
}
