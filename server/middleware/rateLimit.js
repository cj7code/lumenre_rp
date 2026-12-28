/**
 * Tiny in-memory rate limiter (no extra dependency).
 * Student login uses Student ID + Full Name only, so repeated
 * guessing must be slowed down.
 *
 * rateLimit({ windowMs, max, message, keyFn })
 */
const rateLimit = ({ windowMs = 15 * 60 * 1000, max = 20, message, keyFn } = {}) => {
  const hits = new Map();

  // Clean expired entries so memory never grows unbounded
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) if (entry.reset <= now) hits.delete(key);
  }, windowMs);
  timer.unref();

  return (req, res, next) => {
    const key = keyFn ? keyFn(req) : req.ip;
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.reset <= now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    if (entry.count > max) {
      const retry = Math.ceil((entry.reset - now) / 1000);
      res.set("Retry-After", String(retry));
      return res.status(429).json({
        success: false,
        message: message || "Too many attempts. Please try again later.",
      });
    }
    next();
  };
};

module.exports = rateLimit;
