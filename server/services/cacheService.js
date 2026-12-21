const { getRedisClient } = require('../config/redis');

// In-memory TTL fallback store when external Redis is not configured or offline
const memoryStore = new Map();
const localLocks = new Map();

const purgeIfExpired = (key) => {
  const entry = memoryStore.get(key);
  if (!entry) return null;
  if (entry.expiresAt && entry.expiresAt <= Date.now()) {
    memoryStore.delete(key);
    return null;
  }
  return entry;
};

const cacheGet = async (key) => {
  const client = getRedisClient();
  if (client) {
    try {
      const raw = await client.get(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      // Fall through to memory fallback
    }
  }
  const entry = purgeIfExpired(key);
  return entry ? entry.value : null;
};

const cacheSet = async (key, value, ttlSeconds = 60) => {
  const client = getRedisClient();
  if (client) {
    try {
      await client.set(key, JSON.stringify(value), 'EX', Math.max(1, Math.floor(ttlSeconds)));
      return true;
    } catch {
      // Fall through to memory fallback
    }
  }
  memoryStore.set(key, {
    value,
    expiresAt: Date.now() + Math.max(1, ttlSeconds) * 1000,
  });
  return true;
};

const cacheDel = async (key) => {
  const client = getRedisClient();
  if (client) {
    try {
      await client.del(key);
    } catch {
      // Ignore
    }
  }
  memoryStore.delete(key);
};

const cacheInvalidatePrefix = async (prefix) => {
  const client = getRedisClient();
  if (client) {
    try {
      let cursor = '0';
      do {
        const [nextCursor, keys] = await client.scan(cursor, 'MATCH', `${prefix}*`, 'COUNT', 100);
        cursor = nextCursor;
        if (keys.length > 0) await client.del(...keys);
      } while (cursor !== '0');
    } catch {
      // Ignore
    }
  }
  for (const k of Array.from(memoryStore.keys())) {
    if (k.startsWith(prefix)) memoryStore.delete(k);
  }
};

const cacheWrap = async (key, ttlSeconds, fetcher) => {
  const cached = await cacheGet(key);
  if (cached !== null) {
    return { data: cached, fromCache: true };
  }
  const fresh = await fetcher();
  await cacheSet(key, fresh, ttlSeconds);
  return { data: fresh, fromCache: false };
};

// Temporary Order Verification Codes (24h TTL) backed by Redis + MongoDB Order
const storeVerificationCode = async (code, payload, ttlSeconds = 86400) => {
  if (!code) return false;
  return cacheSet(`verify:code:${String(code).trim()}`, payload, ttlSeconds);
};

const lookupVerificationCode = async (code) => {
  if (!code) return null;
  return cacheGet(`verify:code:${String(code).trim()}`);
};

const consumeVerificationCode = async (code) => {
  if (!code) return;
  await cacheDel(`verify:code:${String(code).trim()}`);
};

// Distributed Lock for Cron & Background Job Coordination
const acquireDistributedLock = async (lockKey, ttlSeconds = 55) => {
  const namespaced = `lock:${lockKey}`;
  const token = `${process.pid}-${Date.now()}`;
  const client = getRedisClient();

  if (client) {
    try {
      const result = await client.set(namespaced, token, 'EX', ttlSeconds, 'NX');
      return result === 'OK' ? token : null;
    } catch {
      // Fall through
    }
  }

  const existing = localLocks.get(namespaced);
  if (existing && existing.expiresAt > Date.now()) {
    return null;
  }
  localLocks.set(namespaced, {
    token,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
  return token;
};

const releaseDistributedLock = async (lockKey, token) => {
  const namespaced = `lock:${lockKey}`;
  const client = getRedisClient();
  if (client && token) {
    try {
      const current = await client.get(namespaced);
      if (current === token) await client.del(namespaced);
    } catch {
      // Ignore
    }
  }
  const local = localLocks.get(namespaced);
  if (local && (!token || local.token === token)) {
    localLocks.delete(namespaced);
  }
};

// Rate Limit Increment Helper
const incrementWindowCounter = async (key, windowSeconds = 60) => {
  const client = getRedisClient();
  if (client) {
    try {
      const count = await client.incr(key);
      if (count === 1) {
        await client.expire(key, windowSeconds);
      }
      const ttl = await client.ttl(key);
      return { count, resetSeconds: ttl > 0 ? ttl : windowSeconds };
    } catch {
      // Fall through to memory counter
    }
  }

  const now = Date.now();
  const entry = memoryStore.get(key);
  if (!entry || entry.expiresAt <= now) {
    const expiresAt = now + windowSeconds * 1000;
    memoryStore.set(key, { count: 1, expiresAt });
    return { count: 1, resetSeconds: windowSeconds };
  }
  entry.count += 1;
  return {
    count: entry.count,
    resetSeconds: Math.max(1, Math.ceil((entry.expiresAt - now) / 1000)),
  };
};

module.exports = {
  cacheGet,
  cacheSet,
  cacheDel,
  cacheInvalidatePrefix,
  cacheWrap,
  storeVerificationCode,
  lookupVerificationCode,
  consumeVerificationCode,
  acquireDistributedLock,
  releaseDistributedLock,
  incrementWindowCounter,
};
