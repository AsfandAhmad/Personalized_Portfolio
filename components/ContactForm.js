import { useState } from 'react';
import { FaPaperPlane } from 'react-icons/fa';
import { Button } from '@/components/ui';

const EMPTY = { name: '', email: '', subject: '', message: '' };
const FIELDS = [
  { name: 'name', label: 'Name', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'subject', label: 'Subject', type: 'text', autoComplete: 'off' },
];

export default function ContactForm({ email }) {
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState('idle'); // idle | sending | success | error

  const [problem, setProblem] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (status !== 'sending') setStatus('idle');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('sending');
    setProblem('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        setProblem((await res.json().catch(() => ({}))).error || '');
        throw new Error('Failed to send');
      }
      setStatus('success');
      setForm(EMPTY);
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {FIELDS.map((f) => (
        <div key={f.name}>
          <label htmlFor={f.name} className="text-[1.02rem]">{f.label}</label>
          <input {...f} maxLength={f.name === 'name' ? 100 : 200} id={f.name} value={form[f.name]} onChange={handleChange} required className="line-field" />
        </div>
      ))}
      <div>
        <label htmlFor="message" className="text-[1.02rem]">Message</label>
        <textarea id="message" maxLength={5000} name="message" value={form.message} onChange={handleChange} required rows={4} className="line-field resize-y" />
      </div>
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>Leave this empty <input type="text" name="fax_number" tabIndex={-1} autoComplete="off" value={form.fax_number || ''} onChange={handleChange} /></label>
      </div>
      <Button type="submit" disabled={status === 'sending'} className="ml-1.5"><FaPaperPlane aria-hidden="true" size={14} /> {status === 'sending' ? 'Sending...' : 'Send message'}</Button>
      <div role="status" aria-live="polite" className="min-h-[1.6em] font-semibold">
        {status === 'success' && <p className="text-green-800">Message sent. Thank you, I&apos;ll get back to you soon.</p>}
        {status === 'error' && <p className="text-crimson">Your message was not sent. {problem || 'Please try again'}{email && <>, or email <a className="underline" href={`mailto:${email}`}>{email}</a></>}.</p>}
      </div>
    </form>
  );
}
