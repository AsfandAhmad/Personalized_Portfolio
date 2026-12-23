import { supabaseAdmin as supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { answer } from '@/lib/assistant';
import { getSiteData } from '@/lib/pageData';
import { deliver, sendChatbotEmail, sendInquiryEmail } from '@/lib/mailer';
import { allow, allowShared, clientIp, DAY, sameOrigin, tooMany } from '@/lib/rateLimit';

export const config = { api: { bodyParser: { sizeLimit: '32kb' } } };

const INQUIRY_FIELDS = ['name', 'email', 'whatsapp', 'requirements', 'budget', 'timeline', 'meetingPreference'];
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Saves one chat row; resolves to whether it worked. */
async function saveLog(row) {
  if (!isSupabaseConfigured()) return false;
  try {
    const { error } = await supabase.from('chatbot_logs').insert([row]);
    if (error) console.error('Chatbot log error:', error);
    return !error;
  } catch (e) {
    console.error('Chatbot log error:', e);
    return false;
  }
}

const isBusy = (res) => (allow('chat:all', 380, 10 * 60 * 1000) ? false
  : tooMany(res, 600, 'The assistant is very busy right now. Please try again in a few minutes.') || true);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!sameOrigin(req, res)) return undefined;
  const ip = clientIp(req);
  if (!allow(`chat:${ip}`, 20, 60 * 1000) || !allow(`chat10:${ip}`, 60, 10 * 60 * 1000)) {
    return tooMany(res, 60, 'You are sending messages very quickly. Please wait a minute and try again.');
  }

  const { type, projectData } = req.body || {};
  const message = clean(req.body?.message, 1000);
  const sessionId = clean(req.body?.sessionId, 64) || 'anonymous';

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }
  try {
    // Handle project inquiry submissions
    if (type === 'project_inquiry' && projectData && typeof projectData === 'object') {
      if (!allow(`inquiry:${ip}`, 5, 10 * 60 * 1000)) {
        return tooMany(res, 600, 'Too many inquiries. Please try again in a few minutes.');
      }
      if (!(await allowShared('submit', ip, 10, DAY))) {
        return tooMany(res, DAY, 'You have reached the limit of 10 submissions a day. Please try again tomorrow.');
      }
      // Overall cap last, so visitors who are already blocked cannot use it up.
      if (isBusy(res)) return undefined;
      const inquiry = Object.fromEntries(INQUIRY_FIELDS.map((k) => [k, clean(projectData[k], 1000)]));
      const saved = await saveLog({ session_id: sessionId, user_message: `PROJECT INQUIRY: ${inquiry.name} (${inquiry.email})`, bot_response: JSON.stringify(inquiry) });
      if (!(await deliver(sendInquiryEmail(inquiry), saved, 7000))) {
        return res.status(503).json({ error: 'Inquiry could not be saved or emailed' });
      }
      return res.status(200).json({ reply: 'Project inquiry submitted!', success: true });
    }

    // Questions are not submissions, so they get a larger daily allowance.
    if (!(await allowShared('chat', ip, 100, DAY))) {
      return tooMany(res, DAY, 'You have reached the limit of 100 questions a day. Please use the Contact page or come back tomorrow.');
    }
    if (isBusy(res)) return undefined;
    const { reply: botResponse, startInquiry = false } = answer(message, await getSiteData('skills', 'projects', 'experience', 'certifications'));
    await saveLog({ session_id: sessionId, user_message: message, bot_response: botResponse });
    // The visitor has their answer either way, so never wait for this email.
    // A few emails per visitor are enough; the rest of the chat is in Admin > Chat Logs.
    if (allow(`chatmail:${ip}`, 5, 60 * 60 * 1000)) {
      await deliver(sendChatbotEmail({ sessionId, userMessage: message, botResponse }), true);
    }
    return res.status(200).json({ reply: botResponse, startInquiry });
  } catch (error) {
    console.error('Chatbot API error:', error);
    return res.status(500).json({ error: 'Failed to process message' });
  }
}
