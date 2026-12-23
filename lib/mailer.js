import nodemailer from 'nodemailer';
import { waitUntil } from '@vercel/functions';
import { defaultSettings } from '@/lib/settings';
import { allow, allowShared, DAY } from '@/lib/rateLimit';

// Values pasted into Vercel often keep their quote marks, and Google shows app
// passwords with spaces. Neither is part of the real value.
const clean = (v) => (v || '').trim().replace(/^["']+|["']+$/g, '').trim();
const isAddress = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const owner = defaultSettings.contact.email;
const user = [clean(process.env.EMAIL_USER), owner].find(isAddress);
const to = [clean(process.env.EMAIL_TO), user].find(isAddress);
const passwords = [process.env.EMAIL_PASS, process.env.APP_PASSWORD].map((v) => clean(v).replace(/\s/g, '')).filter(Boolean);
// A Gmail app password is always 16 letters, so prefer the value that looks like one.
const pass = passwords.find((v) => /^[a-z]{16}$/i.test(v)) || passwords[0] || '';
const port = parseInt(clean(process.env.EMAIL_PORT), 10) || 587;

const transporter = nodemailer.createTransport({
  host: clean(process.env.EMAIL_HOST) || 'smtp.gmail.com',
  port,
  secure: port === 465,
  requireTLS: port !== 465,
  auth: { user, pass },
  connectionTimeout: 8000,
  greetingTimeout: 8000,
  socketTimeout: 10000,
});

const HOUR = 60 * 60 * 1000;
// The most emails of each kind in a day, counted across all servers: 100 in total.
const PER_DAY = { contact: 40, inquiry: 20, chat: 30, login: 10 };
const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`).replace(/\n/g, '<br>');
const oneLine = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);

/**
 * Emails the site owner. Returns false when email is not set up or the hourly
 * cap is reached, which protects the inbox and Gmail's daily limit in a flood.
 */
async function notify({ kind, from, subject, title, rows, replyTo }) {
  if (!pass || !allow(`mail:${kind}`, 15, HOUR) || !(await allowShared(`mailday:${kind}`, 'site', PER_DAY[kind], DAY))) return false;
  await transporter.sendMail({
    from: { name: from, address: user },
    to,
    replyTo,
    subject: oneLine(subject),
    text: rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
    html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#fff8f2;color:#2a1a16;padding:28px;border-top:6px solid #b91c1c">
      <h2 style="color:#b91c1c;margin:0 0 18px">${escapeHtml(title)}</h2>
      ${rows.map(([k, v]) => `<p style="margin:0 0 12px"><strong>${escapeHtml(k)}</strong><br>${escapeHtml(v)}</p>`).join('')}
    </div>`,
  });
  return true;
}

/**
 * Sends an email without making the visitor wait for Gmail. When nothing was
 * saved the email is the only copy, so then it waits and reports the result.
 * `wait` gives a saved message a few seconds to go out before answering.
 */
export async function deliver(sending, saved, wait = 0) {
  const result = sending.catch((e) => { console.error('Notification email error:', e); return false; });
  if (!saved) return result;
  waitUntil(result);
  if (wait) await Promise.race([result, new Promise((done) => { setTimeout(done, wait); })]);
  return true;
}

/** Sends the owner a test and explains any problem in plain words, for admin. */
export async function sendTestEmail() {
  if (!pass) return { ok: false, problem: 'This site has no email password. Add APP_PASSWORD in Vercel for Production, then redeploy.' };
  try {
    await transporter.sendMail({ from: { name: 'Portfolio', address: user }, to, subject: 'Your portfolio email alerts work', text: 'This test was sent from your admin panel. New messages from your site will arrive at this address.' });
    return { ok: true, to };
  } catch (e) {
    console.error('Test email error:', e);
    const looksRight = /^[a-z]{16}$/i.test(pass);
    if (e.code === 'EAUTH') return { ok: false, problem: `Gmail refused the password for ${user}. ${looksRight ? 'Check it was created in that same Gmail account and not deleted.' : 'It does not look like an app password, which is 16 letters.'} Update APP_PASSWORD in Vercel, then redeploy.` };
    return { ok: false, problem: `Could not reach the mail server (${e.code || 'unknown error'}). Remove EMAIL_HOST and EMAIL_PORT in Vercel if you added them, then redeploy.` };
  }
}

export const sendContactEmail = ({ name, email, subject, message }) => notify({
  kind: 'contact',
  from: 'Portfolio Contact',
  subject: `Portfolio message from ${name} (${email}): ${subject}`,
  title: 'New contact message',
  rows: [['Name', name], ['Email', email], ['Subject', subject], ['Message', message]],
  replyTo: email,
});

export const sendInquiryEmail = (p) => notify({
  kind: 'inquiry',
  from: 'Portfolio Chatbot',
  subject: `New project inquiry from ${p.name} (${p.email})`,
  title: 'New project inquiry',
  rows: [['Name', p.name], ['Email', p.email], ['WhatsApp', p.whatsapp], ['Requirements', p.requirements], ['Budget', p.budget], ['Timeline', p.timeline], ['Meeting', p.meetingPreference]],
  // Press Reply to answer the client. Left out if the address is not a valid one.
  replyTo: /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(p.email) ? p.email : undefined,
});

// Same subject for a whole conversation, so Gmail keeps it in one thread.
export const sendChatbotEmail = ({ sessionId, userMessage, botResponse }) => notify({
  kind: 'chat',
  from: 'Portfolio Chatbot',
  subject: `Someone is chatting on your portfolio (${sessionId.slice(0, 8)})`,
  title: 'New chat message',
  rows: [['Visitor', userMessage], ['Bot', botResponse]],
});

export const sendLoginEmail = (ip) => notify({
  kind: 'login',
  from: 'Portfolio Security',
  subject: 'New sign-in to your portfolio admin',
  title: 'Someone signed in to your admin panel',
  rows: [['Time', `${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`], ['IP address', ip], ['Was this you?', 'If not, change ADMIN_PASSWORD in Vercel and redeploy. That also signs everyone out.']],
});
