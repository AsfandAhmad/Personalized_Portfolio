import { supabaseAdmin as supabase, isSupabaseConfigured, fetchSettings } from '@/lib/supabaseClient';
import { chatbotKnowledge as defaultKnowledge } from '@/lib/fallbackData';
import { mergeSettings } from '@/lib/settings';
import { deliver, sendChatbotEmail, sendInquiryEmail } from '@/lib/mailer';
import { allow, clientIp, tooMany } from '@/lib/rateLimit';

export const config = { api: { bodyParser: { sizeLimit: '32kb' } } };

const INQUIRY_FIELDS = ['name', 'email', 'whatsapp', 'requirements', 'budget', 'timeline', 'meetingPreference'];
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Answers written in Admin > Site settings replace the built-in ones. */
async function loadKnowledge() {
  const { chat, education } = mergeSettings(await fetchSettings());
  const saved = Object.fromEntries(Object.entries(chat).filter(([, text]) => text.trim()));
  const studies = education
    .map((e) => `${[e.title, e.institution].filter(Boolean).join(', ')}${e.status ? ` (${e.status})` : ''}. ${e.description || ''}`.trim())
    .join('\n');
  return { ...defaultKnowledge, ...(studies && { education: studies }), ...saved };
}

/**
 * Simple rule-based chatbot that matches keywords and responds accordingly.
 * Can be extended with OpenAI / other AI services.
 */
function generateBotResponse(message, chatbotKnowledge) {
  const msg = message.toLowerCase().trim();

  // Greetings
  if (/^(hi|hello|hey|howdy|greetings|sup|what'?s up)/i.test(msg)) {
    const greetings = chatbotKnowledge.greetings;
    return greetings[Math.floor(Math.random() * greetings.length)];
  }

  // Skills
  if (/skill|tech|language|framework|tool|stack|proficien|know/i.test(msg)) {
    return chatbotKnowledge.skills;
  }

  // Projects
  if (/project|work|portfolio|build|built|creat/i.test(msg)) {
    return chatbotKnowledge.projects;
  }

  // Experience
  if (/experience|job|career|company|work history|resume|cv/i.test(msg)) {
    return chatbotKnowledge.experience;
  }

  // Education
  if (/education|university|college|degree|study|student|fast|nuces|academic/i.test(msg)) {
    return chatbotKnowledge.education;
  }

  // Contact
  if (/contact|reach|email|phone|call|message|connect/i.test(msg)) {
    return chatbotKnowledge.contact;
  }

  // Availability / Hire
  if (/hire|available|freelance|open|opportunity|position|project|work together|collaborate/i.test(msg)) {
    return chatbotKnowledge.availability;
  }

  // Tech stack of portfolio
  if (/this (site|portfolio|website)|how.*built|tech.*stack.*portfolio/i.test(msg)) {
    return chatbotKnowledge.tech_stack;
  }

  // Thank you
  if (/thank|thanks|thx/i.test(msg)) {
    return "You're welcome! 😊 Let me know if there's anything else I can help with.";
  }

  // Goodbye
  if (/bye|goodbye|see you|later/i.test(msg)) {
    return "Goodbye! 👋 Feel free to come back anytime. Have a great day!";
  }

  // Fallback
  const fallbacks = chatbotKnowledge.fallback;
  return fallbacks[Math.floor(Math.random() * fallbacks.length)];
}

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

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const ip = clientIp(req);
  if (!allow(`chat:${ip}`, 20, 60 * 1000)) {
    return tooMany(res, 60, 'You are sending messages very quickly. Please wait a minute and try again.');
  }

  const { type, projectData } = req.body || {};
  const message = clean(req.body?.message, 1000);
  const sessionId = clean(req.body?.sessionId, 64) || 'anonymous';

  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }
  // Overall cap, for floods that come from many addresses at once.
  if (!allow('chat:all', 200, 10 * 60 * 1000)) {
    return tooMany(res, 600, 'The assistant is very busy right now. Please try again in a few minutes.');
  }

  try {
    // Handle project inquiry submissions
    if (type === 'project_inquiry' && projectData && typeof projectData === 'object') {
      if (!allow(`inquiry:${ip}`, 5, 10 * 60 * 1000)) {
        return tooMany(res, 600, 'Too many inquiries. Please try again in a few minutes.');
      }
      const inquiry = Object.fromEntries(INQUIRY_FIELDS.map((k) => [k, clean(projectData[k], 1000)]));
      const saved = await saveLog({ session_id: sessionId, user_message: `PROJECT INQUIRY: ${inquiry.name} (${inquiry.email})`, bot_response: JSON.stringify(inquiry) });
      if (!(await deliver(sendInquiryEmail(inquiry), saved))) {
        return res.status(503).json({ error: 'Inquiry could not be saved or emailed' });
      }
      return res.status(200).json({ reply: 'Project inquiry submitted!', success: true });
    }

    // Regular chatbot response
    const botResponse = generateBotResponse(message, await loadKnowledge());
    await saveLog({ session_id: sessionId, user_message: message, bot_response: botResponse });
    // The visitor has their answer either way, so never wait for this email.
    await deliver(sendChatbotEmail({ sessionId, userMessage: message, botResponse }), true);
    return res.status(200).json({ reply: botResponse });
  } catch (error) {
    console.error('Chatbot API error:', error);
    return res.status(500).json({ error: 'Failed to process message' });
  }
}
