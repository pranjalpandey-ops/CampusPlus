const { incrementWindowCounter } = require('../services/cacheService');

const createRateLimiter = ({
  windowSeconds = 60,
  maxRequests,
  max,
  keyPrefix,
  prefix,
  skip,
  message = 'Too many requests. Please slow down and try again shortly.',
} = {}) => {
  const effectiveMax = Number(maxRequests ?? max ?? 120);
  const effectivePrefix = keyPrefix || prefix || 'rl:api';

  return async (req, res, next) => {
    if (process.env.DISABLE_RATE_LIMIT === 'true') {
      return next();
    }
    if (typeof skip === 'function' && skip(req)) {
      return next();
    }

    try {
      const actorKey = req.user?._id ? `u:${req.user._id}` : `ip:${req.ip || 'local'}`;
      const bucketKey = `${effectivePrefix}:${actorKey}`;
      const { count, resetSeconds } = await incrementWindowCounter(bucketKey, windowSeconds);

      res.setHeader('X-RateLimit-Limit', String(effectiveMax));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, effectiveMax - count)));
      res.setHeader('X-RateLimit-Reset', String(resetSeconds));

      if (count > effectiveMax) {
        res.setHeader('Retry-After', String(resetSeconds));
        return res.status(429).json({
          success: false,
          message,
          retryAfterSeconds: resetSeconds,
        });
      }
      return next();
    } catch {
      return next();
    }
  };
};

module.exports = { createRateLimiter };
