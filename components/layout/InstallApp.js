import { useEffect, useState, useSyncExternalStore } from 'react';
import { FaDownload } from 'react-icons/fa';
import { Button } from '@/components/ui';

// The browser offers the install prompt once, often before these buttons
// mount, so it is kept here and shared by every copy of the button.
let prompt = null;
const listeners = new Set();
const setPrompt = (p) => { prompt = p; listeners.forEach((fn) => fn()); };
const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); setPrompt(e); });
  window.addEventListener('appinstalled', () => setPrompt(null));
}

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
// iPads report themselves as Macs, but Macs have no touch screen.
const isApplePhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** Install button on Android and desktop Chrome, instructions on iPhone, nothing once installed. */
export default function InstallApp({ className = '' }) {
  const available = useSyncExternalStore(subscribe, () => prompt, () => null);
  const [apple, setApple] = useState(false);
  useEffect(() => { setApple(isApplePhone() && !isInstalled()); }, []);

  if (available) {
    const install = async () => {
      available.prompt();
      await available.userChoice;
      setPrompt(null); // a prompt can only be used once
    };
    return <div className={className} data-install="button"><Button size="sm" variant="ghost" className="mx-1.5" onClick={install}><FaDownload aria-hidden="true" size={14} /> Install app</Button></div>;
  }
  if (apple) {
    return (
      <details className={className} data-install="iphone">
        <summary className="flex min-h-[44px] cursor-pointer items-center font-semibold text-crimson">Install on iPhone</summary>
        <p className="pb-2">In Safari, tap the Share button, then “Add to Home Screen”.</p>
      </details>
    );
  }
  return null;
}
