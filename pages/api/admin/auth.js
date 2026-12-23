import crypto from 'crypto';
import { serialize } from 'cookie';
import { COOKIE_NAME, MAX_AGE, createToken, isAdmin } from '@/lib/adminSession';
import { deliver, sendLoginEmail } from '@/lib/mailer';
import { allow, allowShared, clearLimit, clientIp, DAY, sameOrigin, tooMany } from '@/lib/rateLimit';

export const config = { api: { bodyParser: { sizeLimit: '4kb' } } };

/**
 * Admin Authentication API
 * POST /api/admin/auth - Login with username/password
 * DELETE /api/admin/auth - Logout
 * GET /api/admin/auth - Check session
 */

// The login lives only in environment variables, never in the code.
const { ADMIN_UID, ADMIN_PASSWORD } = process.env;

const digest = (v) => crypto.createHash('sha256').update(String(v)).digest();
const matches = (given, expected) => crypto.timingSafeEqual(digest(given), digest(expected));

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  switch (req.method) {
    // ─── LOGIN ─────────────────────────────────────────────
    case 'POST': {
      if (!ADMIN_UID || !ADMIN_PASSWORD) {
        console.error('ADMIN_UID and ADMIN_PASSWORD are not set');
        return res.status(503).json({ error: 'Sign-in is unavailable right now' });
      }
      if (!sameOrigin(req, res)) return undefined;
      const { uid, password } = req.body || {};
      if (!uid || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
      }
      const ip = clientIp(req);
      if (!allow(`login:${ip}`, 8, 15 * 60 * 1000)) {
        return tooMany(res, 900, 'Too many attempts. Please wait 15 minutes and try again.');
      }

      if (!(await allowShared('login-day', ip, 30, DAY))) {
        return tooMany(res, DAY, 'Too many sign-in attempts today. Please try again tomorrow.');
      }

      const valid = [matches(uid, ADMIN_UID), matches(password, ADMIN_PASSWORD)].every(Boolean);
      if (!valid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      clearLimit(`login:${ip}`);
      await deliver(sendLoginEmail(ip), true);
      const token = createToken();

      // Set HTTP-only cookie
      res.setHeader('Set-Cookie', serialize(COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: MAX_AGE,
      }));

      return res.status(200).json({ success: true, message: 'Logged in successfully' });
    }

    // ─── CHECK SESSION ─────────────────────────────────────
    case 'GET': {
      return res.status(200).json({ authenticated: isAdmin(req) });
    }

    // ─── LOGOUT ────────────────────────────────────────────
    case 'DELETE': {
      res.setHeader('Set-Cookie', serialize(COOKIE_NAME, '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
      }));

      return res.status(200).json({ success: true, message: 'Logged out' });
    }

    default:
      return res.status(405).json({ error: 'Method not allowed' });
  }
}
