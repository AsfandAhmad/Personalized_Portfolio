import { requireAdmin } from '@/lib/adminSession';
import { sendTestEmail } from '@/lib/mailer';
import { allow, sameOrigin, tooMany } from '@/lib/rateLimit';

/** POST /api/admin/test-email - checks that email alerts work on this server */
export default async function handler(req, res) {
  if (!requireAdmin(req, res)) return undefined;
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!sameOrigin(req, res)) return undefined;
  if (!allow('testmail:all', 10, 60 * 60 * 1000)) return tooMany(res, 3600, 'Too many test emails. Please try again in an hour.');
  const result = await sendTestEmail();
  return result.ok ? res.status(200).json(result) : res.status(502).json({ error: result.problem });
}
