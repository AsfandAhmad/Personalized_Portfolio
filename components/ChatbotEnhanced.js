import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import { motion, AnimatePresence } from 'framer-motion';
import { FaRobot, FaTimes, FaPaperPlane, FaWhatsapp } from 'react-icons/fa';
import { v4 as uuidv4 } from 'uuid';
import { useSite } from '@/components/layout/SiteContext';
import { getPrimaryResumeUrl } from '@/lib/resumes';
import { whatsappUrl } from '@/lib/settings';

export default function ChatbotEnhanced() {
  const { about, settings } = useSite();
  const { contact, chat, headings } = settings;
  const firstName = (about.name || 'Asfand').split(' ')[0];
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: '1',
      role: 'bot',
      text: chat.welcome || `Hi! I'm ${firstName}'s assistant. Ask me about projects, skills or availability, or start a project discussion.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId] = useState(() => uuidv4());
  const [conversationMode, setConversationMode] = useState('general'); // general, project_inquiry
  const [projectData, setProjectData] = useState({
    name: '',
    email: '',
    whatsapp: '',
    requirements: '',
    budget: '',
    timeline: '',
    meetingPreference: '',
  });
  const [collectionStep, setCollectionStep] = useState(0); // 0: mode selection, 1: name, 2: email, 3: whatsapp, 4: requirements, 5: budget, 6: timeline, 7: meeting, 8: complete
  
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const panelRef = useRef(null);
  const openerRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ block: 'nearest' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    if (!isOpen) return undefined;
    inputRef.current?.focus();
    const key = (e) => {
      if (e.key === 'Escape') { setIsOpen(false); openerRef.current?.focus(); }
      if (e.key !== 'Tab') return;
      // Keep keyboard focus inside the open panel.
      const items = [...panelRef.current.querySelectorAll('button:not(:disabled), input, a')];
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge || !panelRef.current.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? items[items.length - 1] : items[0]).focus(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [isOpen]);

  const close = () => { setIsOpen(false); openerRef.current?.focus(); };

  const addBotMessage = (text) => {
    setMessages((prev) => [...prev, { id: uuidv4(), role: 'bot', text }]);
  };

  const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  };

  const validateWhatsApp = (number) => {
    // Remove spaces, dashes, and plus signs
    const cleaned = number.replace(/[\s\-+]/g, '');
    // Check if it's a valid phone number (8-15 digits)
    return /^\d{8,15}$/.test(cleaned);
  };

  const handleProjectInquiryFlow = async (userInput) => {
    const steps = [
      { key: 'name', question: "Great! Let's get started. What's your name?", validator: (val) => val.length > 1 },
      { key: 'email', question: "Nice to meet you! What's your email address?", validator: validateEmail },
      { key: 'whatsapp', question: "Perfect! What's your WhatsApp number? (Include country code)", validator: validateWhatsApp },
      { key: 'requirements', question: "Tell me about your project. What are you looking to build?", validator: (val) => val.length > 10 },
      { key: 'budget', question: "What's your estimated budget range? (e.g., $5000-$10000, or 'Open to discuss')", validator: (val) => val.length > 2 },
      { key: 'timeline', question: "When would you like the project completed? (e.g., '2 months', 'ASAP', 'Flexible')", validator: (val) => val.length > 2 },
      { key: 'meetingPreference', question: "Would you like to schedule a meeting? (Yes/No)", validator: (val) => val.length > 0 },
    ];

    if (collectionStep === 0) {
      // Starting project inquiry
      setCollectionStep(1);
      addBotMessage(steps[0].question);
      return;
    }

    if (collectionStep > 0 && collectionStep <= steps.length) {
      const currentStep = steps[collectionStep - 1];
      
      // Validate input
      if (!currentStep.validator(userInput)) {
        addBotMessage(`Hmm, that doesn't look right. ${currentStep.question}`);
        return;
      }

      // Store the data
      setProjectData((prev) => ({ ...prev, [currentStep.key]: userInput }));

      // Move to next step or complete
      if (collectionStep < steps.length) {
        setCollectionStep(collectionStep + 1);
        addBotMessage(steps[collectionStep].question);
      } else {
        // Complete the inquiry
        setCollectionStep(8);
        await completeProjectInquiry({ ...projectData, [currentStep.key]: userInput });
      }
    }
  };

  const completeProjectInquiry = async (data) => {
    try {
      // Log to database and send email
      const response = await fetch('/api/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `PROJECT INQUIRY: ${JSON.stringify(data)}`,
          sessionId,
          type: 'project_inquiry',
          projectData: data,
        }),
      });
      if (!response.ok) throw new Error('Inquiry was not saved');

      const meetingText = data.meetingPreference.toLowerCase().includes('yes')
        ? "\n\n📅 Asfand will reach out on WhatsApp to schedule a meeting within 24 hours."
        : "\n\nAsfand will review your requirements and get back to you via email within 24 hours.";

      addBotMessage(
        `✅ Perfect! I've got all the details:\n\n` +
        `📧 Email: ${data.email}\n` +
        `📱 WhatsApp: ${data.whatsapp}\n` +
        `💼 Project: ${data.requirements.substring(0, 100)}...\n` +
        `💰 Budget: ${data.budget}\n` +
        `⏱️ Timeline: ${data.timeline}${meetingText}\n\n` +
        `💬 You can also reach Asfand directly on WhatsApp:\n${whatsappUrl(contact.whatsapp)}\n\n` +
        `Thank you for reaching out! 🚀`
      );

      // Reset conversation
      setConversationMode('general');
      setCollectionStep(0);
      setProjectData({
        name: '',
        email: '',
        whatsapp: '',
        requirements: '',
        budget: '',
        timeline: '',
        meetingPreference: '',
      });
    } catch (error) {
      console.error('Error completing inquiry:', error);
      setCollectionStep(7); // the next answer sends the inquiry again
      addBotMessage(`Oops! Your inquiry was not sent. Answer Yes or No again to retry, or email directly at: ${contact.email}`);
    }
  };

  const handleGeneralQuery = async (userInput) => {
    // Check if user wants to start a project
    // Questions such as "what projects has he built?" go to the chat API instead.
    const wantsProject = /^\s*projects?[.!]?\s*$|\b(hire|hiring|quote|pric(e|ing)|start (a|my|our) project|(need|want|looking for) (a|an|someone)|(build|develop|create|make) (me|us|my|our)|work with (you|him|asfand))\b/i;

    if (wantsProject.test(userInput) && conversationMode === 'general') {
      setConversationMode('project_inquiry');
      addBotMessage(
        "Excellent! I'd love to help you start a project with Asfand. 🚀\n\n" +
        "I'll collect some information to ensure we understand your needs perfectly."
      );
      setTimeout(() => {
        handleProjectInquiryFlow(userInput);
      }, 1500);
      return;
    }

    // Otherwise, use the regular chatbot API
    setIsTyping(true);
    try {
      const res = await fetch('/api/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userInput, sessionId }),
      });

      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { id: uuidv4(), role: 'bot', text: data.reply || "I'm not sure how to respond to that. Can I help you with something else?" },
      ]);
    } catch (error) {
      console.error('Chatbot error:', error);
      addBotMessage("Sorry, I'm having trouble connecting. Please try again.");
    } finally {
      setIsTyping(false);
    }
  };

  const handleSend = async (text = input) => {
    if (!text.trim()) return;

    const userMessage = text.trim();
    inputRef.current?.focus();
    setInput('');
    setMessages((prev) => [...prev, { id: uuidv4(), role: 'user', text: userMessage }]);

    // Route to appropriate handler
    if (conversationMode === 'project_inquiry' && collectionStep > 0) {
      await handleProjectInquiryFlow(userMessage);
    } else {
      await handleGeneralQuery(userMessage);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const inInquiry = conversationMode === 'project_inquiry' && collectionStep > 0;
  const cancelInquiry = () => {
    setConversationMode('general');
    setCollectionStep(0);
    addBotMessage('No problem, I cancelled the project inquiry. What else would you like to know?');
    inputRef.current?.focus();
  };
  const quickReplies = [
    ['Show resume', () => window.open(getPrimaryResumeUrl(about.resume_url), '_blank', 'noopener')],
    ['Start a project', () => handleSend('I want to start a project')],
    [`Contact ${firstName}`, () => { setIsOpen(false); router.push('/contact'); }],
  ];

  return (
    <>
      <motion.button
        ref={openerRef}
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-ember to-crimson text-white shadow-xl md:right-6"
        style={{ bottom: 'calc(var(--tabbar) + env(safe-area-inset-bottom) + 16px)' }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        aria-label={headings.chat}
        aria-haspopup="dialog"
      >
        <FaRobot aria-hidden="true" size={24} />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div aria-hidden="true" onClick={close} className="fixed inset-0 z-[70] bg-orange-200/40 backdrop-blur-md"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} />
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="chat-title"
              initial={{ x: '110%' }}
              animate={{ x: 0 }}
              exit={{ x: '110%' }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 right-0 z-[80] flex w-full flex-col border-l border-flame/30 bg-gradient-to-br from-[#fff3e4] to-[#ffdfc2] px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-[calc(env(safe-area-inset-top)+16px)] shadow-2xl sm:inset-y-5 sm:right-5 sm:w-[460px] sm:rounded-[22px] sm:border"
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 id="chat-title" className="h-card text-[1.8rem]">{headings.chat}</h2>
                <button type="button" onClick={close} aria-label="Close chat" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-flame/15"><FaTimes aria-hidden="true" size={20} /></button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1" role="log" aria-live="polite">
                {messages.map((msg) => (
                  <motion.div key={msg.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className={`w-fit max-w-[92%] whitespace-pre-line break-words rounded-2xl px-4 py-3 text-[1.03rem] leading-relaxed ${msg.role === 'user' ? 'ml-auto bg-crimson text-white' : 'bg-flame/15 text-ink'}`}>
                    {msg.text.replace(/\*\*/g, '')}
                  </motion.div>
                ))}
                {isTyping && (
                  <div className="flex w-fit gap-1.5 rounded-2xl bg-flame/15 px-4 py-4" role="img" aria-label="Typing">
                    {[0, 150, 300].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-crimson" style={{ animationDelay: `${d}ms` }} />)}
                  </div>
                )}
                {inInquiry && <button type="button" className="chip" onClick={cancelInquiry}>Cancel inquiry</button>}
                {!inInquiry && (
                  <div className="flex flex-wrap gap-2 pt-1">{quickReplies.map(([label, run]) => <button key={label} type="button" className="chip" onClick={run}>{label}</button>)}</div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-full border border-ink/50 bg-white/50 pl-5 pr-1.5 focus-within:border-crimson">
                <input ref={inputRef} type="text" maxLength={1000} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyPress}
                  aria-label="Type your question" placeholder="Type your question" className="min-h-[54px] min-w-0 flex-1 bg-transparent text-[1.05rem] text-ink placeholder:text-ink/75 focus:outline-none" />
                <button type="button" onClick={() => handleSend()} disabled={!input.trim()} aria-label="Send" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-crimson text-white transition-opacity disabled:opacity-40"><FaPaperPlane aria-hidden="true" size={16} /></button>
              </div>
              {inInquiry && <p className="mt-2 flex items-center gap-2 text-[0.95rem]"><FaWhatsapp aria-hidden="true" /> Your details will be sent to {firstName}</p>}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
