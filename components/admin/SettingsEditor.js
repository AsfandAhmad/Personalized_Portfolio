import { useEffect, useState } from 'react';
import { FaPlus, FaTrash } from 'react-icons/fa';
import { contrast, defaultSettings, mergeSettings, resolveTheme, SETTINGS_ID } from '@/lib/settings';
import { AdminButton } from './ui';

const URL = '/api/admin/site_settings';

function Section({ title, hint, children }) {
  return (
    <section className="glass p-5 md:p-6">
      <h3 className="h-card text-[1.6rem]">{title}</h3>
      {hint && <p className="mt-1 text-[1rem] text-ink/85">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Field({ label, value, onChange, area, placeholder }) {
  const Tag = area ? 'textarea' : 'input';
  return (
    <label className="block text-[1rem] font-semibold">
      {label}
      <Tag className="field mt-1 font-normal" rows={area ? 3 : undefined} value={value || ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** Editable list of objects, used for stats and education. */
function Rows({ items, fields, empty, addLabel, onChange }) {
  const set = (i, key, v) => onChange(items.map((it, n) => (n === i ? { ...it, [key]: v } : it)));
  return (
    <>
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-2 rounded-xl border border-ink/20 bg-white/50 p-4">
          <div className="grid min-w-0 flex-1 gap-3 md:grid-cols-2">
            {fields.map(([key, label, area]) => <div key={key} className={area ? 'md:col-span-2' : ''}><Field label={label} area={area} value={item[key]} onChange={(v) => set(i, key, v)} /></div>)}
          </div>
          <button type="button" aria-label={`Remove item ${i + 1}`} onClick={() => onChange(items.filter((_, n) => n !== i))} className="flex h-11 w-11 shrink-0 items-center justify-center hover:text-crimson"><FaTrash size={14} /></button>
        </div>
      ))}
      <AdminButton variant="ghost" onClick={() => onChange([...items, empty])}><FaPlus size={11} /> {addLabel}</AdminButton>
    </>
  );
}

const lines = (text) => text.split('\n').map((s) => s.trimStart());
const clean = (list) => list.map((s) => s.trim()).filter(Boolean);
const HEADINGS = { logo: 'Navbar name', tagline: 'Navbar subtitle', about: 'About', skills: 'Skills', projects: 'Projects', resume: 'Resume', certifications: 'Certifications', contact: 'Contact', chat: 'Chat panel' };
const CONTACT = { email: 'Email', whatsapp: 'WhatsApp number', linkedin: 'LinkedIn URL', github: 'GitHub URL', kaggle: 'Kaggle URL', location: 'Location' };
const CHAT = { welcome: 'Welcome message', skills: 'Skills', projects: 'Projects', experience: 'Experience', education: 'Education', contact: 'Contact', availability: 'Availability' };
const COLORS = { background: 'Background', text: 'Text', primary: 'Orange (main)', accent: 'Crimson (accent)', spark: 'Yellow (spark)' };
const MOTION = { scene3d: '3D scenes on desktop', loader: 'Loading screen on first visit', wipe: 'Slanted page-change wipe' };

export default function SettingsEditor({ showToast }) {
  const [form, setForm] = useState(null);
  const [exists, setExists] = useState(false);
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(URL).then(async (res) => {
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setExists(Boolean(body.data?.length));
      setForm(mergeSettings(body.data?.[0]?.data));
    }).catch((e) => setProblem(e.message || 'Could not load settings'));
  }, []);

  if (problem) {
    return (
      <Section title="Site settings are not available yet">
        <p>{problem}</p>
        <p>If your other admin tabs work, run <code className="font-semibold">scripts/upgrade-v6.sql</code> once in the Supabase SQL Editor, then reload. If they fail too, the database connection itself needs fixing.</p>
      </Section>
    );
  }
  if (!form) return <p>Loading...</p>;

  const group = (key) => (field, v) => setForm({ ...form, [key]: { ...form[key], [field]: v } });
  const set = (key, v) => setForm({ ...form, [key]: v });

  const save = async () => {
    setSaving(true);
    const data = { ...form, mastering: clean(form.mastering), about: { ...form.about, tags: clean(form.about.tags) } };
    try {
      const res = await fetch(exists ? `${URL}?id=${SETTINGS_ID}` : URL, {
        method: exists ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(exists ? { data } : { id: SETTINGS_ID, data }),
      });
      const body = await res.json();
      if (!res.ok || !body.data) throw new Error(body.error || 'Settings were not saved');
      setExists(true);
      showToast('Site settings saved!', 'success');
    } catch (e) { showToast(e.message, 'error'); }
    setSaving(false);
  };

  const { theme } = form;
  const applied = resolveTheme(theme).hex.background;
  const notes = [
    applied.toLowerCase() !== theme.background.toLowerCase() && 'That background is too dark for the glass cards, so the default background will be used.',
    contrast(theme.text, applied) < 10 && 'Text will be darkened on the site so it stays easy to read.',
    contrast('#ffffff', theme.primary) < 4.6 && 'Buttons use a slightly darker shade of the main color so white text stays readable.',
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="sticky top-[84px] z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream/90 py-2 backdrop-blur">
        <h2 className="h-card text-[2rem]">Site settings</h2>
        <AdminButton onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save settings'}</AdminButton>
      </div>

      <Section title="Home stats" hint="Shown on the Home page. Numbers count up when they appear.">
        <Rows items={form.stats} fields={[['value', 'Value, such as 30+'], ['label', 'Label']]} empty={{ value: '', label: '' }} addLabel="Add stat" onChange={(v) => set('stats', v)} />
      </Section>
      <Section title="Education" hint="Shown at the top of the Resume page and used by the chatbot.">
        <Rows items={form.education} fields={[['title', 'Degree'], ['institution', 'Institution'], ['status', 'Year or dates'], ['description', 'Description', true]]}
          empty={{ title: '', institution: '', status: '', description: '' }} addLabel="Add education" onChange={(v) => set('education', v)} />
      </Section>
      <Section title="About page" hint="The bio, photo and resume are in the About / Bio tab.">
        <Field label="Headline (blank uses your name)" value={form.about.headline} onChange={(v) => group('about')('headline', v)} />
        <Field label="Tags, one per line (blank uses your skill categories)" area value={form.about.tags.join('\n')} onChange={(v) => group('about')('tags', lines(v))} />
        <Field label="Currently mastering, one per line (Skills page)" area value={form.mastering.join('\n')} onChange={(v) => set('mastering', lines(v))} />
      </Section>
      <Section title="Theme colors">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(COLORS).map(([k, label]) => (
            <label key={k} className="flex items-center gap-3 font-semibold"><input type="color" value={theme[k]} onChange={(e) => group('theme')(k, e.target.value)} className="h-12 w-14 cursor-pointer rounded border border-ink/30 bg-white p-1" /><span>{label}<br /><span className="font-normal">{theme[k]}</span></span></label>
          ))}
        </div>
        {notes.map((n) => <p key={n}>{n}</p>)}
        <AdminButton variant="ghost" onClick={() => set('theme', defaultSettings.theme)}>Reset colors</AdminButton>
      </Section>
      <Section title="Motion" hint="Phones and visitors who prefer reduced motion always get still artwork.">
        {Object.entries(MOTION).map(([k, label]) => <label key={k} className="flex min-h-[44px] items-center gap-3 font-semibold"><input type="checkbox" checked={form.motion[k]} onChange={(e) => group('motion')(k, e.target.checked)} className="h-5 w-5 accent-[rgb(var(--c-crimson))]" />{label}</label>)}
      </Section>
      <Section title="Navbar and page headings"><div className="grid gap-4 md:grid-cols-2">{Object.entries(HEADINGS).map(([k, l]) => <Field key={k} label={l} value={form.headings[k]} onChange={(v) => group('headings')(k, v)} />)}</div></Section>
      <Section title="Contact details"><div className="grid gap-4 md:grid-cols-2">{Object.entries(CONTACT).map(([k, l]) => <Field key={k} label={l} value={form.contact[k]} onChange={(v) => group('contact')(k, v)} />)}</div></Section>
      <Section title="Chatbot answers" hint="Leave a box blank to use the built-in answer.">{Object.entries(CHAT).map(([k, l]) => <Field key={k} label={l} area value={form.chat[k]} onChange={(v) => group('chat')(k, v)} />)}</Section>
    </div>
  );
}
