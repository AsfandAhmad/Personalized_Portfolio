import { useEffect } from 'react';

/**
 * Discourages casual copying: no right-click menu or developer-tool shortcuts.
 * This is a deterrent only. Browsers always let a determined visitor see the
 * code they were sent, so nothing secret may ever be put in the frontend.
 */
export default function InspectGuard() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return undefined;
    const typing = (e) => e.target.closest?.('input, textarea, [contenteditable]');
    const menu = (e) => { if (!typing(e)) e.preventDefault(); };
    const keys = (e) => {
      const key = e.code?.replace('Key', '');
      const tools = (e.ctrlKey && e.shiftKey) || (e.metaKey && e.altKey);
      if (e.key === 'F12' || (tools && ['I', 'J', 'C', 'K'].includes(key)) || (key === 'U' && ((e.ctrlKey && !e.shiftKey && !e.altKey) || (e.metaKey && e.altKey)))) e.preventDefault();
    };
    document.addEventListener('contextmenu', menu);
    document.addEventListener('keydown', keys, true);
    return () => {
      document.removeEventListener('contextmenu', menu);
      document.removeEventListener('keydown', keys, true);
    };
  }, []);
  return null;
}
