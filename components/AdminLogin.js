import { useState } from 'react';
import { CodeWindowArt } from '@/components/art/Art';
import { Button } from '@/components/ui';

export default function AdminLogin({ onLogin }) {
  const [uid, setUid] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Invalid credentials');
      } else {
        onLogin();
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="art-panel relative grid min-h-screen place-items-center overflow-hidden px-5 py-10">
      <span aria-hidden="true" className="absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full bg-flame/50" />
      <CodeWindowArt className="absolute left-1/2 top-1/2 w-[min(150vw,900px)] -translate-x-1/2 -translate-y-1/2" />
      <div className="glass relative w-full max-w-md p-7 md:p-9">
        <h1 className="h-card mb-6 text-[2.1rem]">Admin sign in</h1>
        <form onSubmit={handleSubmit} className="space-y-5">
          <label className="block text-[1.05rem]">Username
            <input type="text" value={uid} onChange={(e) => setUid(e.target.value)} required autoComplete="username" className="line-field" />
          </label>
          <label className="block text-[1.05rem]">Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" className="line-field" />
          </label>
          {error && <p role="alert" className="font-semibold text-crimson">{error}</p>}
          <Button type="submit" disabled={loading} className="ml-1.5">{loading ? 'Signing in...' : 'Sign in'}</Button>
        </form>
      </div>
    </main>
  );
}
