/**
 * Small in-memory request limiter. Each server instance keeps its own counts,
 * so this slows abuse down; a Vercel Firewall rule is what stops a large attack.
 */
const hits = new Map();
const MAX_KEYS = 5000;

/** Counts one hit and returns false once `max` is passed within the window. */
export function allow(key, max, windowMs) {
  const now = Date.now();
  if (hits.size >= MAX_KEYS) {
    hits.forEach((v, k) => { if (v.reset <= now) hits.delete(k); });
    // Still full: drop the oldest so memory stays bounded.
    if (hits.size >= MAX_KEYS) hits.delete(hits.keys().next().value);
  }
  let entry = hits.get(key);
  if (!entry || entry.reset <= now) {
    entry = { count: 0, reset: now + windowMs };
    hits.set(key, entry);
  }
  entry.count += 1;
  return entry.count <= max;
}

export const clearLimit = (key) => hits.delete(key);

/** Visitor address. Proxy headers are trusted only on Vercel, which sets them itself. */
export function clientIp(req) {
  const forwarded = process.env.VERCEL && (req.headers['x-real-ip'] || req.headers['x-forwarded-for']);
  const ip = String(forwarded || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  if (!ip.includes(':') || ip.includes('.')) return ip;
  // One IPv6 connection owns a whole /64, so count that as a single visitor.
  const [head, tail = ''] = ip.split('::');
  const groups = head.split(':').filter(Boolean);
  const rest = tail.split(':').filter(Boolean);
  while (ip.includes('::') && groups.length + rest.length < 8) groups.push('0');
  return [...groups, ...rest].slice(0, 4).join(':');
}

export function tooMany(res, seconds, error) {
  res.setHeader('Retry-After', String(seconds));
  return res.status(429).json({ error, reply: error });
}
