import { supabaseAdmin as supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { deliver, sendContactEmail } from '@/lib/mailer';
import { allow, allowShared, clientIp, DAY, sameOrigin, tooMany } from '@/lib/rateLimit';

export const config = { api: { bodyParser: { sizeLimit: '32kb' } } };

const LIMITS = { name: 100, email: 200, subject: 200, message: 5000 };

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!sameOrigin(req, res)) return undefined;
  const ip = clientIp(req);
  if (!allow(`contact10:${ip}`, 5, 10 * 60 * 1000)) {
    return tooMany(res, 600, 'Too many messages. Please try again in a few minutes.');
  }

  // Hidden field that people never see, so only a bot fills it in.
  if (req.body?.fax_number) {
    return res.status(400).json({ error: 'Please leave the hidden field empty' });
  }

  const form = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    const value = req.body?.[key];
    if (typeof value !== 'string' || !value.trim()) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (value.length > max) {
      return res.status(400).json({ error: `Please keep the ${key} under ${max} characters` });
    }
    form[key] = value.trim();
  }
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(form.email)) {
    return res.status(400).json({ error: 'Invalid email address' });
  }

  // Contact messages and chat inquiries share one daily allowance.
  if (!(await allowShared('submit', ip, 10, DAY))) {
    return tooMany(res, DAY, 'You have reached the limit of 10 messages a day. Please try again tomorrow.');
  }
  // Overall cap, for floods that come from many addresses at once.
  if (!allow('contact:all', 50, 10 * 60 * 1000)) {
    return tooMany(res, 600, 'The contact form is very busy right now. Please try again in a few minutes.');
  }

  let saved = false;
  if (isSupabaseConfigured()) {
    try {
      const { error } = await supabase.from('messages').insert([{ ...form, read: false }]);
      if (error) console.error('Contact save error:', error);
      saved = !error;
    } catch (e) {
      console.error('Contact save error:', e);
    }
  }

  if (!(await deliver(sendContactEmail(form), saved, 7000))) {
    return res.status(503).json({ error: 'Message could not be saved or emailed' });
  }
  return res.status(200).json({ success: true, message: 'Message sent successfully' });
}
