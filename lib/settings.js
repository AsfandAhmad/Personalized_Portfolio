/**
 * Site settings: everything that is not already a Supabase content table.
 * Stored as one JSON row in `site_settings` (see scripts/upgrade-v6.sql)
 * and edited in Admin > Site settings. These defaults are used for any field
 * that has not been saved yet, so the site works before the table exists.
 */
export const SETTINGS_ID = 'main';

export const defaultSettings = {
  stats: [
    { value: '30+', label: 'projects' },
    { value: '6 mo+', label: 'experience' },
    { value: '3+', label: 'clients' },
  ],
  about: { headline: '', tags: [] },
  mastering: ['Advanced Backend Systems', 'System Design & Architecture', 'Cloud & Deployment'],
  education: [
    {
      title: 'BS Computer Science',
      institution: 'FAST NUCES',
      status: '4th year, expected 2027',
      description:
        'Focused on Software Engineering, AI & Machine Learning, and Full-Stack Development. Active member of technical societies and hackathon organizer.',
    },
  ],
  headings: {
    logo: 'AsfandAhmed',
    tagline: 'Full-Stack & AI Engineer',
    about: 'About me',
    skills: 'Skills',
    projects: 'Projects',
    resume: 'Journey',
    certifications: 'Certifications',
    contact: 'Let’s talk',
    chat: 'Ask about Asfand',
  },
  contact: {
    email: 'mrasfandahmed@gmail.com',
    whatsapp: '+92 312 3513049',
    linkedin: 'https://www.linkedin.com/in/asfand-ahmed-91b210278/',
    github: 'https://github.com/AsfandAhmad',
    kaggle: 'https://www.kaggle.com/asfandahmed098765',
    location: 'Available worldwide (remote)',
  },
  chat: { welcome: '', skills: '', projects: '', experience: '', education: '', contact: '', availability: '' },
  theme: { background: '#fff8f2', text: '#2a1a16', primary: '#ea580c', accent: '#b91c1c', spark: '#fbbf24' },
  motion: { scene3d: true, loader: true, wipe: true },
};

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

const text = (v) => (['string', 'number'].includes(typeof v) ? String(v) : '');
const rows = (list, keys) => list.filter(isObject).map((r) => Object.fromEntries(keys.map((k) => [k, text(r[k])])));

/** Repairs list items and blank headings so odd saved data cannot break a page. */
function normalise(s) {
  return {
    ...s,
    stats: rows(s.stats, ['value', 'label']),
    education: rows(s.education, ['title', 'institution', 'status', 'description']),
    mastering: s.mastering.map(text).filter(Boolean),
    about: { ...s.about, tags: s.about.tags.map(text).filter(Boolean) },
    headings: Object.fromEntries(Object.entries(s.headings).map(([k, v]) => [k, v.trim() || defaultSettings.headings[k]])),
  };
}

/** Saved values win; anything missing or of the wrong type keeps its default. */
export const mergeSettings = (saved) => normalise(merge(saved, defaultSettings));

function merge(saved, base) {
  if (!isObject(saved)) return base;
  const out = {};
  for (const key of Object.keys(base)) {
    const a = base[key];
    const b = saved[key];
    if (isObject(a)) out[key] = merge(b, a);
    else if (Array.isArray(a)) out[key] = Array.isArray(b) ? b : a;
    else out[key] = typeof b === typeof a ? b : a;
  }
  return out;
}

export const whatsappUrl = (number) => `https://wa.me/${String(number || '').replace(/\D/g, '')}`;

/** Only http(s) links reach an href, whatever was typed into admin. */
export const safeUrl = (url) => (/^https?:\/\//i.test(String(url || '').trim()) ? String(url).trim() : null);

/* ── Colour helpers ─────────────────────────────────────────────────────── */
const HEX = /^#[0-9a-f]{6}$/i;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminance = (c) => {
  const [r, g, b] = c.map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
export const contrast = (a, b) => (HEX.test(a) && HEX.test(b) ? ratio(rgb(a), rgb(b)) : 0);

/** Darken a colour until it reaches the wanted contrast against a light one. */
function darkenUntil(color, against, target) {
  let c = color;
  for (let i = 0; i < 60 && ratio(c, against) < target; i += 1) c = c.map((v) => Math.round(v * 0.96));
  return c;
}

/** Validated theme, plus darker variants so text always meets 4.5:1. */
export function resolveTheme(theme = {}) {
  const d = defaultSettings.theme;
  const pick = (k) => (HEX.test(theme[k] || '') ? theme[k] : d[k]);
  // Cards are light glass, so a dark page background would break them.
  const background = luminance(rgb(pick('background'))) > 0.6 ? pick('background') : d.background;
  const bg = rgb(background);
  // The tinted glows are darker than the background, so aim above 4.5.
  const accent = darkenUntil(rgb(pick('accent')), bg, 6);
  return {
    hex: { background, primary: pick('primary'), accent: pick('accent'), spark: pick('spark') },
    vars: {
      '--c-cream': bg,
      '--c-ink': darkenUntil(rgb(pick('text')), bg, 10),
      '--c-flame': rgb(pick('primary')),
      '--c-ember': darkenUntil(rgb(pick('primary')), [255, 255, 255], 4.6),
      '--c-crimson': accent,
      '--c-maroon': accent.map((v) => Math.round(v * 0.68)),
      '--c-spark': rgb(pick('spark')),
    },
  };
}

// html:root outranks the :root defaults in globals.css, whichever loads last.
export const themeCss = (theme) =>
  `html:root{${Object.entries(resolveTheme(theme).vars).map(([k, v]) => `${k}:${v.join(' ')}`).join(';')}}`;
