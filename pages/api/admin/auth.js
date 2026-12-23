import { serialize } from 'cookie';
import { COOKIE_NAME, MAX_AGE, createToken, isAdmin } from '@/lib/adminSession';

/**
 * Admin Authentication API
 * POST /api/admin/auth - Login with username/password
 * DELETE /api/admin/auth - Logout
 * GET /api/admin/auth - Check session
 */

// Hardcoded admin credentials (only one admin)
const ADMIN_UID = process.env.ADMIN_UID || 'AsfandAhmed';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Asfand-10';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  switch (req.method) {
    // ─── LOGIN ─────────────────────────────────────────────
    case 'POST': {
      const { uid, password } = req.body || {};

      if (!uid || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
      }

      if (uid !== ADMIN_UID || password !== ADMIN_PASSWORD) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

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
