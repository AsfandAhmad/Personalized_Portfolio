import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FaHome, FaUser, FaFolderOpen, FaEnvelope, FaEllipsisH, FaCogs, FaRoad, FaCertificate, FaTimes } from 'react-icons/fa';
import { Button } from '@/components/ui';
import InstallApp from './InstallApp';

export const links = [
  { href: '/', name: 'Home', icon: FaHome, tab: true },
  { href: '/about', name: 'About', icon: FaUser, tab: true },
  { href: '/skills', name: 'Skills', icon: FaCogs },
  { href: '/projects', name: 'Projects', icon: FaFolderOpen, tab: true },
  { href: '/resume', name: 'Resume', icon: FaRoad },
  { href: '/certifications', name: 'Certifications', icon: FaCertificate },
  { href: '/contact', name: 'Contact', icon: FaEnvelope, tab: true },
];

const isActive = (path, href) => path === href || (href === '/projects' && path.startsWith('/project/'));

export function TopBar({ logo, tagline }) {
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-40 mx-auto flex max-w-[1440px] items-center justify-between px-5 pt-[calc(env(safe-area-inset-top)+16px)] md:px-9 lg:px-[54px] lg:pt-[22px]">
      <Link href="/" className="pointer-events-auto flex min-h-[44px] flex-col justify-center">
        <span className="h-display text-[1.8rem] leading-none md:text-[2rem]">{logo}<span aria-hidden="true" className="text-crimson">.</span></span>
        <span className="mt-1 text-[0.8rem] font-semibold leading-tight text-ink">{tagline}</span>
        <span className="sr-only">, home</span>
      </Link>
      <Button href="/contact" size="sm" className="pointer-events-auto">Hire me</Button>
    </header>
  );
}

export function SideNav() {
  const { asPath } = useRouter();
  const path = asPath.split(/[?#]/)[0];
  return (
    <nav aria-label="Main" className={`fixed top-1/2 z-40 hidden -translate-y-1/2 rounded-2xl lg:block ${path.startsWith('/project/') ? 'bg-cream/90 py-1' : ''}`} style={{ left: 'max(24px, calc((100vw - 1440px) / 2 + 24px))' }}>
      <ul>
        {links.map(({ href, name }) => {
          const active = isActive(path, href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? 'page' : undefined}
                className={`group flex min-h-[44px] min-w-[44px] items-center px-3 font-display text-[1.25rem] font-bold transition-colors ${active ? 'text-crimson' : 'text-ink hover:text-crimson'}`}>
                <span aria-hidden="true" className={`h-[3px] bg-crimson transition-all duration-300 ${active ? 'mr-1.5 w-3' : 'w-0 group-hover:mr-1.5 group-hover:w-3'}`} />
                {name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

const tabClass = (active) => `flex min-h-[56px] w-full flex-col items-center justify-center gap-1 text-[0.78rem] font-semibold ${active ? 'text-crimson' : 'text-ink'}`;

export function MobileTabs() {
  const router = useRouter();
  const path = router.asPath.split(/[?#]/)[0];
  const [open, setOpen] = useState(false);
  const first = useRef(null);
  const trigger = useRef(null);
  const more = links.filter((l) => !l.tab);

  useEffect(() => { setOpen(false); }, [router.asPath]);
  useEffect(() => {
    if (!open) return undefined;
    first.current?.focus();
    const key = (e) => { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);

  return (
    <div className="lg:hidden">
      <AnimatePresence>
        {open && (
          <>
            <motion.button type="button" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} className="fixed inset-0 z-[45] bg-ink/40"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div id="more-menu" initial={{ y: '110%' }} animate={{ y: 0 }} exit={{ y: '110%' }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-x-3 z-[45] rounded-[22px] border border-white bg-cream p-3 shadow-2xl" style={{ bottom: 'calc(var(--tabbar) + env(safe-area-inset-bottom) + 12px)' }}>
              {more.map(({ href, name, icon: Icon }, i) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} ref={i === 0 ? first : undefined} aria-current={isActive(path, href) ? 'page' : undefined}
                  className={`flex min-h-[52px] items-center gap-4 rounded-xl px-4 font-display text-[1.35rem] font-bold ${isActive(path, href) ? 'bg-crimson text-white' : 'text-ink'}`}>
                  <Icon aria-hidden="true" size={18} /> {name}
                </Link>
              ))}
              <InstallApp className="px-3 pt-2" />
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-50 border-t border-crimson/20 bg-cream/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg">
        <ul className="mx-auto grid h-[var(--tabbar)] max-w-xl grid-cols-5 items-center">
          {links.filter((l) => l.tab).map(({ href, name, icon: Icon }) => {
            const active = isActive(path, href) && !open;
            return <li key={href}><Link href={href} aria-current={active ? 'page' : undefined} className={tabClass(active)}><Icon aria-hidden="true" size={20} />{name}</Link></li>;
          })}
          <li>
            <button ref={trigger} type="button" aria-expanded={open} aria-controls="more-menu" onClick={() => setOpen(!open)} className={tabClass(open || more.some((l) => isActive(path, l.href)))}>
              {open ? <FaTimes aria-hidden="true" size={20} /> : <FaEllipsisH aria-hidden="true" size={20} />}More
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
