const Redis = require('ioredis');

let redisClient = null;
let redisStatus = 'disabled'; // 'connected' | 'connecting' | 'fallback' | 'disabled'
let lastError = null;

const isRedisConfigured = () => {
  if (process.env.REDIS_ENABLED === 'false') return false;
  return Boolean(process.env.REDIS_URL || process.env.REDIS_HOST);
};

const initRedis = async () => {
  if (!isRedisConfigured()) {
    redisStatus = 'fallback';
    return null;
  }

  if (redisClient && redisClient.status === 'ready') {
    redisStatus = 'connected';
    return redisClient;
  }

  try {
    const options = {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableReadyCheck: true,
      connectTimeout: 2500,
      retryStrategy: (times) => {
        if (times > 3) return null; // Stop retrying so fallback stays clean
        return Math.min(times * 250, 1000);
      },
    };

    redisClient = process.env.REDIS_URL
      ? new Redis(process.env.REDIS_URL, options)
      : new Redis({
          host: process.env.REDIS_HOST || '127.0.0.1',
          port: Number(process.env.REDIS_PORT || 6379),
          password: process.env.REDIS_PASSWORD || undefined,
          ...options,
        });

    redisClient.on('ready', () => {
      redisStatus = 'connected';
      lastError = null;
      console.log('⚡ Redis Cache & Rate-Limit Engine Connected.');
    });

    redisClient.on('error', (err) => {
      lastError = err.message;
      if (redisStatus !== 'fallback') {
        redisStatus = 'fallback';
        console.warn('⚠️ Redis unavailable, using in-memory TTL cache fallback:', err.message);
      }
    });

    redisClient.on('end', () => {
      if (redisStatus === 'connected') redisStatus = 'fallback';
    });

    redisStatus = 'connecting';
    await redisClient.connect();
    await redisClient.ping();
    redisStatus = 'connected';
    return redisClient;
  } catch (err) {
    lastError = err.message;
    redisStatus = 'fallback';
    if (redisClient) {
      try {
        redisClient.disconnect();
      } catch {
        // Ignore disconnect error
      }
      redisClient = null;
    }
    return null;
  }
};

const getRedisClient = () => (redisClient && redisClient.status === 'ready' ? redisClient : null);

const getRedisHealth = async () => {
  const client = getRedisClient();
  if (!client) {
    return {
      status: isRedisConfigured() ? 'fallback' : 'fallback (REDIS_URL not set)',
      mode: 'memory-ttl-fallback',
      lastError: lastError || null,
    };
  }

  const start = Date.now();
  try {
    await client.ping();
    return {
      status: 'connected',
      mode: 'redis',
      latencyMs: Date.now() - start,
    };
  } catch (err) {
    return {
      status: 'degraded',
      mode: 'memory-ttl-fallback',
      lastError: err.message,
    };
  }
};

const closeRedis = async () => {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    }
    redisClient = null;
    redisStatus = 'disabled';
  }
};

module.exports = {
  initRedis,
  getRedisClient,
  getRedisHealth,
  closeRedis,
  isRedisConfigured,
};
