import crypto from 'crypto';

/**
 * Signed admin session cookie. The signature is checked instead of a list kept
 * in memory, because on Vercel each request may reach a different instance.
 */
export const COOKIE_NAME = 'admin_session';
export const MAX_AGE = 24 * 60 * 60; // 24 hours, in seconds

const secrets = [process.env.SUPABASE_SERVICE_ROLE_KEY, process.env.ADMIN_PASSWORD].filter(Boolean);
// With no secret configured, sessions last only as long as this process.
const key = crypto.createHash('sha256').update(secrets.length ? `admin-session:${secrets.join(':')}` : crypto.randomBytes(32)).digest();

const sign = (payload) => crypto.createHmac('sha256', key).update(payload).digest('hex');

export function createToken() {
  const payload = `${Date.now() + MAX_AGE * 1000}.${crypto.randomBytes(8).toString('hex')}`;
  return `${payload}.${sign(payload)}`;
}

export function isAdmin(req) {
  const [expires, nonce, signature = ''] = String(req.cookies?.[COOKIE_NAME] || '').split('.');
  const expected = Buffer.from(sign(`${expires}.${nonce}`));
  const given = Buffer.from(signature);
  return given.length === expected.length && crypto.timingSafeEqual(given, expected) && Number(expires) > Date.now();
}

/** Answers 401 and returns false when the request has no valid admin session. */
export function requireAdmin(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (isAdmin(req)) return true;
  res.status(401).json({ error: 'Please sign in again' });
  return false;
}
