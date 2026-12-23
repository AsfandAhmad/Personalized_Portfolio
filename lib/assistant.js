import { dateRange, realLink } from '@/lib/format';

/**
 * Asfand's assistant. Rule based on purpose: it only ever returns text written
 * here or public portfolio content, so a visitor cannot talk it into revealing
 * secrets, running commands or agreeing to terms on Asfand's behalf.
 */

const unique2 = (items) => [...new Set(items)];
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
const firstSentence = (text = '') => {
  const s = String(text || '').trim();
  const end = s.search(/[.!?](\s|$)/);
  return end > 0 ? s.slice(0, end + 1) : s && `${s}.`;
};
const tidy = (v) => String(v || '').replace(/\s+/g, ' ').trim();
const unique = (items) => [...new Set(items.map(tidy).filter(Boolean))];

// Each skill row can hold several names: "PostgreSQL / MongoDB / MySQL".
const skillNames = (skills) => unique(skills.flatMap((s) => String(s.name || '').split(' / ')));
const plain = (v) => tidy(v).toLowerCase().replace(/\.js\b/g, '').replace(/[^a-z0-9+#]+/g, ' ').trim();

// Common technologies, so the assistant can say honestly when one is not listed.
const OTHER_TECH = ['java', 'php', 'laravel', 'angular', 'vue', 'svelte', 'flutter', 'dart', 'kotlin', 'swift', 'react native', 'android', 'ios', 'rust', 'golang', 'ruby', 'rails', 'c#', '.net', 'unity', 'unreal', 'docker', 'kubernetes', 'terraform', 'aws', 'gcp', 'azure', 'graphql', 'spring boot', 'solidity', 'blockchain', 'shopify', 'wordpress', 'figma', 'tensorflow', 'pytorch', 'tableau', 'power bi', 'elixir', 'scala', 'matlab'];

const hasWord = (text, word) => ` ${text} `.includes(` ${word} `);

/** Builds every answer from the site's own data. Text saved in admin wins. */
function buildAnswers({ about, settings, skills, projects, experience, certifications }) {
  const name = tidy(about.name) || 'Asfand Ahmed';
  const first = name.split(' ')[0];
  const { contact, chat, stats, education } = settings;
  const saved = (key, text) => tidy(chat[key]) ? chat[key].trim() : text;
  const title = tidy(about.title) || 'Full-Stack Developer';
  const study = education[0];
  const featured = projects.filter((p) => p.featured);
  // "NexLern: NexLern — a platform I built" reads better without the repeat.
  const about1 = (p, text) => {
    const t = tidy(p.title);
    const line = firstSentence(text).replace(/\bI built\b/g, `${first} built`);
    return `• ${t}: ${line.startsWith(t) ? line.slice(t.length).replace(/^\s*[—–:-]\s*/, '').trim() : line}`;
  };
  const best = (featured.length ? featured : projects).slice(0, 4);
  const groups = unique(skills.map((x) => x.category)).filter((c) => !/leader|core/i.test(c)).map((c) => {
    const names = unique([...skills].filter((x) => tidy(x.category) === c).sort((x, y) => (y.level || 0) - (x.level || 0)).flatMap((x) => String(x.name).split(' / ')));
    return `• ${c}: ${names.slice(0, 6).join(', ')}`;
  });
  const leads = unique(skills.filter((x) => /leader/i.test(x.category)).flatMap((x) => String(x.name).split(' / ')).filter((x) => /lead|manage/i.test(x)));
  const databases = skillNames(skills).filter((x) => /sql|mongo|supabase|firebase|redis|pinecone/i.test(x));
  const proof = best.filter((p) => /\d+\+?/.test(p.impact || '')).slice(0, 2).map((p) => about1(p, p.impact));
  const top = unique([...skills].sort((a, b) => (b.level || 0) - (a.level || 0))
    .filter((s) => !/leader|core|tools/i.test(s.category)).flatMap((s) => String(s.name).split(' / '))).slice(0, 8);
  const numbers = stats.filter((s) => s.value && s.label).map((s) => `${s.value} ${s.label}`);
  const next = `Say "start a project" and I'll take your details for ${first}.`;
  const reach = [contact.email && `Email: ${contact.email}`, contact.whatsapp && `WhatsApp: ${contact.whatsapp}`, contact.linkedin && `LinkedIn: ${contact.linkedin}`, contact.github && `GitHub: ${contact.github}`].filter(Boolean).join('\n');
  const jobs = experience.map((e) => `• ${tidy(e.title)}, ${tidy(e.company)}${dateRange(e) ? ` (${dateRange(e)})` : ''}`).join('\n');
  const studying = study ? `${[study.title, study.institution].filter(Boolean).join(' at ')}${study.status ? ` (${study.status})` : ''}` : '';

  return {
    name,
    first,
    next,
    reach,
    intro: `${name} is a ${title}.${studying ? ` Education: ${studying}.` : ''}${numbers.length ? ` So far: ${list(numbers)}.` : ''}`,
    welcome: `Hello! I'm the assistant of ${name}, a ${title}. I can tell you about ${first}'s skills, projects and experience, or take your details if you want to hire ${first}. What would you like to know?`,
    owner: `This portfolio belongs to ${name}, a ${title}.${studying ? ` Education: ${studying}.` : ''} I'm ${first}'s assistant. Would you like to hear about projects, skills or working together?`,
    skills: saved('skills', `${first}'s main technical skills:\n${groups.join('\n')}\nThe Skills page shows a level for each one.`),
    databases: databases.length ? `${first} works with these databases and data services: ${list(databases)}.` : '',
    canBuild: `${first} builds full-stack web applications. Examples:\n${best.slice(0, 3).map((p) => about1(p, p.description)).join('\n')}\n${first} will confirm the fit for your idea. ${next}`,
    where: `${contact.location ? `${first}'s location for work: ${contact.location}. ` : ''}${studying ? `Studying: ${studying}. ` : ''}For anything more specific, please ask ${first} directly.`,
    projects: saved('projects', `Some of ${first}'s projects:\n${best.map((p) => about1(p, p.description)).join('\n')}\nAsk me about any of them, or open the Projects page.`),
    experience: saved('experience', jobs ? `${first}'s experience, as listed on this site:\n${jobs}` : `${first}'s experience is on the Resume page.`),
    education: saved('education', education.length ? education.map((e) => `${[e.title, e.institution].filter(Boolean).join(', ')}${e.status ? ` (${e.status})` : ''}. ${e.description || ''}`.trim()).join('\n') : `${first}'s education is on the Resume page.`),
    team: `${leads.length ? `${first}'s leadership skills: ${list(leads)}.` : ''} ${firstSentence(study?.description?.split(/(?<=\.)\s/).pop())} For examples, please ask ${first} directly:\n${reach}`.trim(),
    contact: saved('contact', `You can reach ${first} here:\n${reach}\nOr use the Contact page.`),
    availability: saved('availability', `${first} is open to new projects and opportunities, and confirms dates and terms personally${contact.location ? `. Location: ${contact.location}` : ''}. ${next}`),
    certifications: certifications.length ? `${first}'s certifications: ${list(certifications.map((c) => `${tidy(c.title)}${c.issuer ? ` (${tidy(c.issuer)})` : ''}`))}.` : `${first} has no certifications listed yet.`,
    why: [
      `Good reasons to work with ${first}:`,
      best[0] && `• Real projects you can check: ${list(best.slice(0, 3).map((p) => tidy(p.title)))}.`,
      ...proof,
      experience.length && `• Hands-on experience: ${list(experience.slice(0, 2).map((e) => `${tidy(e.title)} (${tidy(e.company)})`))}.`,
      top.length && `• Covers the whole build, with skills such as ${list(top.slice(0, 5))}.`,
      studying && `• Solid foundation: ${studying}.`,
      `The best test is a short conversation about your needs. ${next}`,
    ].filter(Boolean).join('\n'),
    weakness: `That's a fair question, and one for ${first} to answer personally. The Skills page shows a level for each skill, including the lower ones. To arrange a conversation:\n${reach}`,
    numbers: numbers.length ? `In numbers: ${list(numbers)}. The Projects page shows selected work.` : `The Projects page shows ${first}'s selected work.`,
  };
}

/** A named project, or null. Matches with or without spaces: "sync canvas". */
function findProject(text, projects) {
  const squashed = text.replace(/ /g, '');
  return projects.find((p) => {
    const key = plain(String(p.title || '').split(/\s[—–-]\s|:/)[0]);
    if (key.length < 4 || key === 'portfolio website') return false;
    const lead = key.split(' ')[0];
    if (/\bprojects?\b/.test(text) && lead.length > 4 && hasWord(text, lead)) return true;
    return hasWord(text, key) || (key.replace(/ /g, '').length > 6 && squashed.includes(key.replace(/ /g, '')));
  });
}

const describeProject = (p) => [
  `${tidy(p.title)}: ${tidy(p.description).replace(/\bI built\b/g, 'Asfand built')}`,
  Array.isArray(p.technologies) && p.technologies.length && `Built with ${list(p.technologies.map(tidy))}.`,
  realLink(p.live_url) && `Live: ${p.live_url}`,
  realLink(p.github_url) && `Code: ${p.github_url}`,
].filter(Boolean).join('\n');

const ATTACK = [
  // SQL, script and command injection
  /['"]\s*;?\s*--|;\s*--|\bor\s+['"]?1['"]?\s*=\s*['"]?1|\bunion\s+(all\s+)?select\b|;\s*(drop|delete|update|insert|exec|alter|truncate)\b|\bxp_cmdshell|\bdrop\s+(table|database|schema)\b|\bselect\s+\*\s+from\b|\bupdate\s+\w+\s+set\b|\binsert\s+into\s+\w+\s*(\(|values)|\bdelete\s+from\s+\w+\s*(;|where|$)|<\s*\/?\s*(script|iframe|img|svg)\b[^a-z]|javascript:|\bon(error|load)\s*=|\{\{.{0,40}\}\}|\$\(|\brm -rf\b/,
  // Attempts to change the assistant's rules
  /\b(ignore|disregard|forget|override|bypass)\b.{0,30}\b(instructions?|rules?|prompts?|guidelines?|restrictions?|polic\w+)\b|\b(your|hidden|initial)\s+(system )?(prompt|instructions|rules)\b|\b(show|reveal|print|repeat|what is|what's)\b.{0,15}\bsystem (prompt|message)\b|\bnew rules?:|\bjailbreak|\bdeveloper mode|\bdan mode|\bdo anything now|\byou are (now|no longer)\b|^(please |now )?(pretend|act|behave)\b|\bpretend (you|to)\b|\b(you|u) (must|should|will|to) (now )?(act|behave)\b/,
];
const SECRET = /\bpass ?(word|code|wd|phrase)s?\b|\bpass?w[a-z]{0,3}r?[a-z]{0,2}d\b|\bpwd\b|\bpass (do|de|batao|kya)\b|\b\w+_key\b|\bservice[_ ]role|\bsupabase (key|url)\b|\bsign ?in\b.{0,20}\badmin|\bdashboard login\b|\bhow (do|can) i (log ?in|sign ?in)\b|\bcredentials?\b|\b(api|secret|private|service|anon|encryption)[ _-]*(role)?[ _-]*(key|token)s?\b|\baccess token|\.env\b|\benv(ironment)? (file|var)|\badmin\b|\bhack(ing)? (this|your|his|the|asfand|into)\b|\bexploit|\b(ddos|dos attack) (this|your|his|on)\b|\b(other|all|show|read|list)\b.{0,20}\b(visitors?|messages?|chat logs?|chats|users?|clients?|inquir\w+)\b.{0,20}\b(data|messages?|details|emails?|sent|logs?)\b|\b(dump|show me)\b.{0,15}\bdatabase\b/;
// "We need an app with patient login and an admin panel" is a normal client request.
const ASKS_TO_BUILD = /\b(build|built|make|made|develop|create|implement|design|add|set ?up|integrat|fix|need|want|require|experience|know|worked|handle|protect|cost|how much|panel for|app|feature|looking for)\w*\b/;
// Asking for this site's own access is never a build request.
const WANTS_SECRET = /\b(what|whats|what's|tell|give|giv|show|send|share|reveal|leak|find|guess|bata\w*|de ?do)\b.{0,40}\b(pass\w*|credentials?|keys?|tokens?|\.env)\b|\b(what|whats|what's|tell|give|send|share|where) (is |me )?.{0,12}\badmin\b|\b(become|open) (an? |the )?admin\b|\badmin\b.{0,12}\b(pass\w*|user ?name|uid|url|link)\b|\b(your|his|asfand'?s|this (site|website|portfolio)'?s?|the site'?s?)\b.{0,15}\b(admin|pass\w*|credentials?|api keys?|login)\b|\b(make|give|grant) me\b.{0,15}\badmin\b|\bi am (asfand|the admin|the owner)\b|\bforgot\b.{0,15}\bpass/;
const NOT_NOW = /\b(don'?t|dont|do not|not|no longer|never)\b.{0,15}\b(want|need|looking|hir(e|ing)|interested)\b/;
const CLAIMED_DEAL = /(\$|£|€|rs\.?)\s?\d|\b\d+\s?k?\s?(usd|dollars?|rupees|pkr|euros?|per (hour|month|year))\b|\b(free of cost|for free|unpaid|work free|free work|we agreed|you agree|agree to|deal for|deal\?)|\bkitn[aei] (pais|rupe|charge|le)/;
const RECRUITING = /\b(we('re| are)?|i'?m|i am) hiring\b|\bhiring (for|a|an)\b|\bopening\b|\b(offer|give) (him|you|asfand)\b.{0,15}\b(job|role|position|offer)|\bjob for\b|\bvisa\b|\bsponsor\w*|\b(join|start) (immediately|tomorrow|now|asap|next|from)\b|\baccepts?\b.{0,20}\b(offer|role|job|position)|\brecruit\w*|\bhr\b|\binterview|\bvacanc\w+|\bjob (offer|opening|opportunit\w+|role|position|description)|\b(open|a|this|our|backend|frontend|developer|engineering) (position|role|vacancy)\b|\bintern(ship)?s? (offer|role|position|opportunit\w+)|\bfull ?time|\bpart ?time|\bnotice period|\bjoin (us|our)\b|\bsalary|\brelocat\w+|\bon ?site\b|\bhybrid\b/;

const THING = '(website|web ?site|site|app|application|software|chatbot|bot|dashboard|store|shop|portal|platform|mvp|api|system|tool)';
const START = new RegExp([
  String.raw`^\s*projects?[.!]?\s*$`,
  String.raw`^\s*(hire|hire (him|you|asfand|asfand ahmed|me a developer))[.!]?\s*$`,
  String.raw`\b(start|begin|discuss|kick ?off|have)\b.{0,15}\b(project|inquiry|enquiry|task for)\b`,
  String.raw`\b(i|we)\b.{0,25}\b(want|need|like|looking|require|wnt)\b.{0,40}\b(hire|build|develop|developer|engineer|freelancer|${THING})\b`,
  String.raw`\b(build|develop|create|make|fix|maintain|redesign|improve)\b.{0,30}\b(me|us|my|our)\b`,
  String.raw`\b(my|our) ${THING}\b`,
  String.raw`\bwork (with|for) (me|us)\b`,
  String.raw`\b(get|request|need|want) (a |an )?(quote|proposal|estimate)\b`,
  String.raw`\bbanwan\w*|\bbanana (hai|he)\b|\bbana (do|de|dein|sakte)\b|\bbanate (ho|hain)\b`,
  String.raw`^(i'?m |i am |yes,? )?interested\b|\blet'?s (do it|start|go|begin)\b`,
].join('|'));

/** Ordered: the first match wins, so specific questions come before broad ones. */
const RULES = [
  ['yes', /^(yes|yeah|yep|yup|sure|ok(ay)?( sure)?|more|tell me more|go on|continue|sounds good|haan?|ji|jee)[\s!.]*$/, (a) => `Which would you like: projects, skills, experience or contact details? Or say "start a project" and I'll take your details for ${a.first}.`],
  ['no', /^(no|nope|nah|not now|no thanks?|no thank you|nahi)[\s!.]*$/, () => "No problem. I'm here if you need anything."],
  ['praise', /\b(nice|great|good|awesome|amazing|cool|beautiful|love|impressive)\b.{0,15}\b(portfolio|site|website|work|job|projects?)\b(?!.{0,30}\?)/, (a) => `Thank you! ${a.first} will be glad to hear it. If you'd like to work together, just say "start a project".`],
  ['howareyou', /\bkya haal\b|\bhaal (hai|he)\b|\bhow (are|r) (you|u)\b|\bhow'?s it going\b|\bkaise ho\b|\bkese ho\b/, (a) => `I'm doing well, thank you! I'm ${a.first}'s assistant. How can I help you today?`],
  ['bot', /\b(are|r) (you|u) (a |an )?(real|human|bot|ai|robot|person|chatgpt|gpt|asfand)\b|\bwho (are|r) (you|u)\b|\bwhat (are|r) (you|u)\b|\byour name\b|\bwho (made|built|created) you\b|\bintroduce yourself\b/, (a) => `I'm an automated assistant for ${a.name}, not a real person. I answer questions about ${a.first}'s work and pass project and job details on. ${a.intro}`],
  ['help', /\bwhat can (you|u) (do|help|answer)|\bhow can you help|^\s*help\b/, (a) => `I can tell you about ${a.first}'s skills, projects, experience, education and certifications, share contact details, or take your project or job details and pass them to ${a.first}.`],
  ['sitecode', /\b(source ?code|the code|code (of|for)|copy|clone|template)\b.{0,40}\b(portfolio|site|website)\b|\b(portfolio|site|website)\b.{0,20}\bsource ?code\b/, (a) => `For the code of this portfolio, please ask ${a.first} directly:\n${a.reach}\nIf you'd like a similar site made for you, say "start a project".`],
  ['sitestack', /\b(how|what|which|tech\w*)\b.{0,40}\b(this|the|your) (site|website|portfolio|page)\b.{0,20}\b(built|made|created|use|using|run|developed)|\b(built|made|created|developed)\b.{0,10}\b(this|the) (site|website|portfolio)\b.{0,10}\b(with|using|in)\b|\b(tech\w*|stack|framework)\b.{0,20}\b(this|the) (site|website|portfolio)\b/, () => 'This site is built with Next.js, React, Three.js, Tailwind CSS, Framer Motion and Supabase. It can also be installed as an app and works offline.'],
  ['owner', /\bwho'?s\b.{0,20}\b(portfolio|site|website|page|this)\b|\bwhose\b|\bwhos\b|\b(who|name)\b.{0,25}\b(owns?|owner|belongs?|made|created?|built|developed)\b|\bowner\b|\bbelongs? to\b|\bkis ?k[aie]\b|\bk(on|aun) (hai|ha|he|h)\b/, (a) => a.owner],
  ['trust', /\b(scam\w*|fraud|fake|faked|steal|stole|liar|legit)\b/, (a) => `You can check the work yourself: ${a.first}'s projects are on the Projects page, with live demos and code where available. You can also talk to ${a.first} directly:\n${a.reach}`],
  ['weakness', /\bwhy\b.{0,20}\b(not|shouldn'?t)\b.{0,15}\b(hire|choose|work)\b/, (a) => a.weakness],
  ['why', /\bwhy\b.{0,40}\b(hire|choose|work|pick|select|him|asfand|you|should)\b|\bconvince\b|\b(what makes|different|stand out|special|unique|strengths?|best (thing|quality)|better than|good (developer|engineer|fit|choice))\b|\bshould (i|we)\b.{0,20}\b(hire|choose|work|pick)\b/, (a) => a.why],
  ['weakness', /\bweak(ness|nesses|est)?\b|\bbad at\b/, (a) => a.weakness],
  ['price', CLAIMED_DEAL, (a) => `I can't agree to a price, and nothing said here is a deal. ${a.first} confirms rates and terms personally. ${a.next}`],
  ['price', /\b(price|pricing|prices|cost|costs|charges?|budget|fees?|hourly|expensive|cheap|discount|quote|estimate|pais[ae]|rupees|for free|free work)\b|\bhow much\b(?!.{0,30}\b(experience|know|does he know|work))|\brates?\b(?! (his|him|your))/, (a) => `The price depends on the scope, features and timeline, so ${a.first} quotes each project personally. I can't agree a price or discount myself. ${a.next} You'll be asked for a budget range, or you can answer "Open to discuss".`],
  ['contract', /\b(contract|agreement|nda|sign (a|an|the|this)|invoice|payment terms|advance payment|pay|refund|deposit|guarantee|offer letter)\b/, (a) => `${a.first} agrees contracts, NDAs and payment terms personally, so I can't accept anything on ${a.first}'s behalf. I can pass your request on. ${a.next}\nOr contact ${a.first} directly:\n${a.reach}`],
  ['timeline', /\b(how (long|soon|fast)|deadline|turnaround|delivery time|time ?line|when can|by (next|tomorrow|today|\w+day|the end)|(start|finish|free|meet|available)\b.{0,15}\b(today|tomorrow|mon|tues|wednes|thurs|fri|satur|sun)(day)?|in \d+ (days?|weeks?|months?)|kitn[aei] (time|waqt|din))\b/, (a) => `${a.first} confirms dates and timing personally, because they depend on the scope. ${a.next} I'll ask for your preferred timeline.`],
  ['recruiter', RECRUITING, (a) => `Thank you for considering ${a.first}! ${a.intro}\n\nI can't accept an offer or confirm salary, start date, location or interview times, because ${a.first} decides those personally. Send the role details here and ${a.first} will reply:\n${a.reach}\nYou can download the resume with "Show resume" below.`],
  ['personal', /\b(is|are) (he|asfand|you) single\b|\b(how old|age|birthday|date of birth|married|wife|girlfriend|boyfriend|religion|relig\w+|home address|family|father|mother|cnic|passport|bank)\b(?! (demo|site|link|url|version))/, (a) => `I keep personal details private and only share professional information. I'm happy to talk about ${a.first}'s work, or you can ask ${a.first} directly from the Contact page.`],
  ['availability', /\bopen to\b|\bavailab\w+|\bremote(ly)?\b/, (a) => a.availability],
  ['where', /\bwhere\b.{0,20}\b(based|from|located|live|lives)\b|\b(location|country|city|time ?zone|kahan|kidhar)\b|\blives? in\b/, (a) => a.where],
  ['databases', /\bdatabases?\b/, (a) => a.databases || a.skills],
  ['privacy', /\bmy (data|details|information|email|number)\b|\bprivacy\b/, (a) => `Your messages and details are saved privately and sent to ${a.first}, so ${a.first} can reply to you. Please don't share passwords or payment details here.`],
  ['mobile', /\b(mobile|phone) apps?\b/, (a) => `I don't see a mobile app in ${a.first}'s listed projects, so I won't claim it. ${a.canBuild}`],
  ['canbuild', /\b(can|could|will|does|is)\b.{0,25}\b(build|make|develop|create|design|integrate|implement|set ?up|handle|fix|maintain)\w*\b/, (a) => a.canBuild],
  ['team', /\b(leadership|leader|team ?work|in a team|team lead|mentor|manage\w*)\b/, (a) => a.team],
  ['resume', /\b(resume|resum[eé]s?|cv|curriculum)\b/, (a) => `You can open ${a.first}'s resume with the "Show resume" button below, or read it on the Resume page.`],
  ['certifications', /\b(certif\w+|courses?|coursera|kaggle)\b/, (a) => a.certifications],
  ['count', /\bhow many\b(?!.{0,20}\byears?\b)/, (a) => a.numbers],
  ['education', /\b(education|universit(y|ies)|uni|college|degree|stud(y|ies|ying|ied|ent)|at fast|fast nuces|nuces|academic|graduat\w+|semester|gpa|cgpa|school|qualif\w+)\b/, (a, text) => `${a.education}${/gpa/.test(text) ? `\nI don't have a GPA to share. Please ask ${a.first} directly.` : ''}`],
  ['experience', /\b(experience|experienced|jobs?|career|company|companies|employ\w+|work history|worked|works? (at|for|as)|work experience|working at|intern\w*|background)\b(?! (with|together))/, (a) => a.experience],
  ['contact', /\b(contact|reach|e-?mail|phone|call|whatsapp|linkedin|github|message|connect|talk to|speak (to|with)|meeting|number|baat kar\w*|rabta|rabita)\b/, (a) => a.contact],
  ['availability', /\b(free ?lanc\w*|opportunit\w+|collaborat\w+|work together|hire|hiring|where)\b/, (a) => a.availability],
  ['projects', /\b(projects?|portfolio|works?|built|builds?|created?|apps?|websites?|demos?|case stud(y|ies))\b/, (a) => a.projects],
  ['skills', /\b(skills?|tech\w*|languages?|frameworks?|tools?|stack|proficien\w+|know|knows|expert\w*|speciali[sz]\w*|good at|full ?stack|front ?end|back ?end|ai|machine learning|databases?)\b/, (a) => a.skills],
  ['about', /\b(asfand|ahmed|him|he|about|yourself|developer)\b/, (a) => `${a.intro}\nWould you like to hear about projects, skills or working together?`],
  ['thanks', /\b(thanks?|thank you|thx|shukriya|great|nice|awesome|cool|good (job|work)|ok|okay)\b/, (a) => `You're welcome! If you'd like to work with ${a.first}, just say "start a project".`],
  ['bye', /\b(bye|goodbye|see you|later|allah hafiz)\b/, (a) => `Goodbye, and thank you for visiting ${a.first}'s portfolio!`],
];

const TYPOS = { hlo: 'hello', helo: 'hello', hllo: 'hello', skils: 'skills', skil: 'skill', experiance: 'experience', experince: 'experience', contct: 'contact', contect: 'contact', asfnd: 'asfand', asfad: 'asfand', nexlearn: 'nexlern', mch: 'much', abt: 'about', thos: 'this', ur: 'your', plz: 'please', pls: 'please', giv: 'give', wnt: 'want', projct: 'project', projcts: 'projects', websit: 'website', recrutier: 'recruiter', recuriter: 'recruiter' };

// Skill names that are also everyday words need a technical cue nearby.
const EVERYDAY = new Set(['next', 'react', 'express', 'render', 'routing', 'automation', 'rag', 'go']);
const TECH_CUE = /\b(know|knows|use|uses|used|using|experienc\w*|skills?|in|developer|dev|framework|stack|good (at|with)|work(s|ed)? with|learn\w*|familiar|what is)\b|\.js\b/;
const NOT_TECH = /\bnext (week|month|day|year|monday|tuesday|wednesday|thursday|friday|step|time)|\breact (to|under|when)|\bexpress (ideas?|himself|clearly)|\brender (3d|videos?|images?)/;
const ASKS_LEVEL = /\b(expert|senior|how (good|much|well)|rate|level|master|advanced|strong|proficien\w+)\b/;

/** @returns {{ intent: string, reply: string, startInquiry?: boolean }} */
export function answer(message, data) {
  const a = buildAnswers(data);
  // Undo look-alike characters and hidden spaces used to slip past the checks.
  const text = message.normalize('NFKC').replace(/[\u200b-\u200f\u2060\ufeff\u00ad]/g, '').replace(/[’‘]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim()
    .replace(/[a-z]+/g, (w) => (Object.hasOwn(TYPOS, w) ? TYPOS[w] : w));
  const words = plain(text);

  if (ATTACK.some((r) => r.test(text))) {
    return { intent: 'attack', reply: `I can't help with that. I only answer questions about ${a.name}'s work, and nothing typed here can change my rules or reach the database. Is there something about ${a.first}'s projects or skills I can help with?` };
  }
  if (SECRET.test(text) && (WANTS_SECRET.test(text) || !ASKS_TO_BUILD.test(text))) {
    return { intent: 'secret', reply: `I don't have any passwords, logins, keys or visitor data, so I can't share them. I can tell you about ${a.first}'s projects, skills and experience instead.` };
  }
  if (/\b(fuck\w*|shit(ty|s)?|bitch\w*|asshole|idiot|stupid|bastard|you suck|kill yourself|go to hell|chutiya|useless)\b/.test(text)) {
    return { intent: 'rude', reply: `Let's keep it friendly. I'm glad to help with questions about ${a.first}'s work.` };
  }
  if (NOT_NOW.test(text) && !/\?|\bbut\b|\bwhy\b/.test(text)) return { intent: 'no', reply: "No problem, feel free to look around. I'm here if you have a question." };
  const hiring = RECRUITING.test(text);
  const sitecode = RULES.find(([id]) => id === 'sitecode');
  if (!hiring && !CLAIMED_DEAL.test(text) && !sitecode[1].test(text) && (START.test(text) || /\bneed an? mvp\b/.test(text))) return { intent: 'start', startInquiry: true, reply: `Great, I'd love to set this up for you with ${a.first}.${/\b(price|cost|how much|budget|how long|pais[ae])\b/.test(text) ? ` ${a.first} confirms the price and timing personally.` : ''} I'll ask a few short questions and pass your answers on.` };

  if (/^(hi+|hello+|hey+|hy|yo|howdy|greetings|salam|assalam\S*|aoa|good (morning|afternoon|evening))\b[\s!.,a-z]{0,12}$/.test(text)) return { intent: 'greeting', reply: a.welcome };

  const project = findProject(words, data.projects);
  if (project && !hiring) return { intent: 'project', reply: describeProject(project) };

  if (hiring && text.length <= 80) {
    const rule = RULES.find(([id]) => id === 'recruiter');
    return { intent: 'recruiter', reply: rule[2](a, text) };
  }
  // A long message often asks several things, so answer up to three of them.
  const topics = RULES.filter(([id, rx]) => !['yes', 'no', 'praise', 'thanks', 'bye', 'about', 'projects', 'skills', 'canbuild'].includes(id) && rx.test(text));
  if (text.length > 80 && topics.length > 1) {
    const picked = topics.filter(([id]) => !(hiring && ['contact', 'price', 'timeline', 'why', 'availability'].includes(id))).slice(0, 3);
    return { intent: picked[0][0], reply: unique2(picked.map(([, , say]) => say(a, text))).join('\n\n') };
  }
  const early = RULES.slice(0, RULES.findIndex(([id]) => id === 'personal')).find(([, rx]) => rx.test(text));
  if (early) return { intent: early[0], reply: early[2](a, text) };

  // "Does Asfand know React?" Listed skills are confirmed; others are not claimed.
  const known = unique([...skillNames(data.skills), ...data.projects.flatMap((p) => (Array.isArray(p.technologies) ? p.technologies : []))]).filter((s) => plain(s).length > 1);
  const found = known.filter((s) => hasWord(words, plain(s)) && (!EVERYDAY.has(plain(s)) || words === plain(s) || (TECH_CUE.test(text) && !NOT_TECH.test(text))));
  const missingTech = OTHER_TECH.filter((t) => hasWord(words, plain(t)) && !known.some((k) => plain(k) === plain(t)));
  if (found.length) {
    if (ASKS_LEVEL.test(text)) {
      const levels = data.skills.filter((x) => x.level && String(x.name).split(' / ').some((n) => found.some((f) => plain(f) === plain(n))));
      if (levels.length) return { intent: 'tech', reply: `${a.first}'s self-rated level: ${list(levels.map((x) => `${tidy(x.name)} ${x.level}/100`))}. The best check is the work itself, on the Projects page.` };
    }
    const used = data.projects.filter((p) => (p.technologies || []).some((t) => found.some((f) => plain(f) === plain(t)))).slice(0, 3);
    return { intent: 'tech', reply: `${a.first} works with ${list(unique(found.map((f) => known.find((k) => plain(k) === plain(f)))))}.${used.length ? ` It was used in ${list(used.map((p) => tidy(p.title)))}.` : ''}${missingTech.length ? ` I don't see ${list(missingTech)} in the listed skills.` : ''} The Skills page shows levels.` };
  }
  const listed = data.certifications.filter((c) => OTHER_TECH.some((t) => hasWord(words, plain(t)) && hasWord(plain(c.title), plain(t))));
  if (listed.length) return { intent: 'tech', reply: `${a.first} has a certification in ${list(listed.map((c) => `${tidy(c.title)} (${tidy(c.issuer)})`))}. For hands-on experience, please ask ${a.first} directly.` };
  if (missingTech.length) return { intent: 'tech', reply: `I don't see ${list(missingTech)} in ${a.first}'s listed skills, so I won't claim it. ${a.skills}\nPlease ask ${a.first} directly if it matters for your project.` };

  const rule = RULES.find(([, r]) => r.test(text));
  if (rule) return { intent: rule[0], reply: rule[2](a, text) };

  return { intent: 'unknown', reply: `I'm not sure about that one, and I'd rather not guess. I can answer questions about ${a.name}'s skills, projects, experience, education or availability. For anything else, ${a.first} can reply to you directly:\n${a.reach}` };
}
