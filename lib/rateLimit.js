import crypto from 'crypto';
import { supabaseAdmin, isSupabaseConfigured } from '@/lib/supabaseClient';

export const DAY = 24 * 60 * 60;

/**
 * Small in-memory request limiter. Each server instance keeps its own counts;
 * allowShared() below adds one count for all of them.
 */
const hits = new Map();
// Site-wide counts live apart, so a flood of new visitors cannot push them out.
const siteHits = new Map();
const isSiteWide = (key) => key.endsWith(':all') || key.startsWith('mail:') || key.startsWith('mailday:');
const MAX_KEYS = 5000;

/** Counts one hit and returns false once `max` is passed within the window. */
export function allow(key, max, windowMs) {
  const now = Date.now();
  const store = isSiteWide(key) ? siteHits : hits;
  if (hits.size >= MAX_KEYS) {
    hits.forEach((v, k) => { if (v.reset <= now) hits.delete(k); });
    // Still full: drop the oldest so memory stays bounded.
    if (hits.size >= MAX_KEYS) hits.delete(hits.keys().next().value);
  }
  let entry = store.get(key);
  if (!entry || entry.reset <= now) {
    entry = { count: 0, reset: now + windowMs };
    store.set(key, entry);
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

const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

/**
 * Limit shared by every server, kept in the database (scripts/rate-limits.sql).
 * If the database cannot answer, the in-memory count still applies.
 */
export async function allowShared(kind, ip, max, seconds) {
  if (!allow(`${kind}:${ip}`, max, seconds * 1000)) return false;
  if (!secret || !isSupabaseConfigured()) return true;
  try {
    const id = crypto.createHmac('sha256', secret).update(ip).digest('hex').slice(0, 32);
    const { data, error } = await supabaseAdmin.rpc('hit_limit', { p_key: `${kind}:${id}`, p_max: max, p_seconds: seconds }).abortSignal(AbortSignal.timeout(2500));
    if (error) console.error('Shared rate limit unavailable:', error.message);
    return error ? true : data !== false;
  } catch (e) {
    console.error('Shared rate limit unavailable:', e.message);
    return true;
  }
}

/**
 * Browsers always say which site a POST came from. Refusing other or missing
 * origins stops other websites and simple scripts from using the site's API.
 */
export function sameOrigin(req, res) {
  let host = null;
  try { host = new URL(req.headers.origin).host; } catch { /* missing or malformed */ }
  if (host && host === req.headers.host) return true;
  res.status(403).json({ error: 'Please use the website to do this', reply: 'Please use the website to do this' });
  return false;
}
