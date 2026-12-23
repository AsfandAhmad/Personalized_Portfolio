import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { motion, useScroll, useSpring } from 'framer-motion';

/** First-visit loading screen. The bar follows real work: page, fonts, images. */
export function Loader({ enabled, name }) {
  const [percent, setPercent] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!enabled || document.documentElement.dataset.loaded) return undefined;
    let frame;
    let shown = 0;
    let finished = false;
    const started = performance.now();
    const images = [...document.images].filter((i) => i.loading !== 'lazy');
    let fonts = false;
    document.fonts?.ready.then(() => { fonts = true; });
    const tick = () => {
      const loaded = images.filter((i) => i.complete).length / (images.length || 1);
      const real = (document.readyState === 'complete' ? 40 : 15) + (fonts ? 30 : 0) + loaded * 30;
      // Never hold a visitor longer than 3.5 seconds.
      const target = performance.now() - started > 3500 ? 100 : real;
      shown = Math.min(target, shown + 3);
      setPercent(Math.round(shown));
      if (shown >= 100) {
        setDone(true);
        finished = true;
        try { sessionStorage.setItem('loaded', '1'); } catch { /* private mode */ }
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      // Coming back from admin must not replay it.
      if (finished) document.documentElement.dataset.loaded = '1';
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <div className="loader" data-done={done} role="status" aria-label="Loading">
      <div className="w-[min(78vw,420px)]" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/favicon.svg" alt="" className="mx-auto mb-6 h-24 w-24 rounded-[24px] shadow-xl" style={{ animation: 'bob 1.4s ease-in-out infinite' }} />
        <div className="h-display flex items-end justify-between text-[2.6rem]"><span>{name.split(' ')[0]}</span><span className="text-crimson">{percent}%</span></div>
        <div className="mt-3 h-4 -skew-x-12 overflow-hidden bg-ink/10">
          <div className="h-full origin-left bg-gradient-to-r from-flame to-crimson" style={{ transform: `scaleX(${percent / 100})` }} />
        </div>
      </div>
    </div>
  );
}

/** Slanted red wipe plus a thin bar while the next page's data loads. */
export function PageWipe({ enabled }) {
  const router = useRouter();
  const [phase, setPhase] = useState('idle');
  const [busy, setBusy] = useState(false);
  const covered = useRef(0);

  useEffect(() => {
    let timer;
    const path = (url) => url.split(/[?#]/)[0];
    const start = (url, { shallow } = {}) => {
      if (shallow || path(url) === path(window.location.pathname)) return;
      clearTimeout(timer);
      covered.current = performance.now();
      setBusy(true);
      setPhase('cover');
      // If the next page is slow, uncover the current one; the bar keeps going.
      timer = setTimeout(() => setPhase('reveal'), 900);
    };
    const finish = () => {
      clearTimeout(timer);
      setBusy(false);
      timer = setTimeout(() => {
        setPhase((p) => (p === 'cover' ? 'reveal' : p));
        timer = setTimeout(() => setPhase('idle'), 220);
      }, Math.max(0, 200 - (performance.now() - covered.current)));
    };
    router.events.on('routeChangeStart', start);
    router.events.on('routeChangeComplete', finish);
    router.events.on('routeChangeError', finish);
    return () => {
      clearTimeout(timer);
      router.events.off('routeChangeStart', start);
      router.events.off('routeChangeComplete', finish);
      router.events.off('routeChangeError', finish);
    };
  }, [router.events]);

  return (
    <>
      {enabled && <div className="wipe" data-phase={phase} aria-hidden="true" />}
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[95] h-1 origin-left bg-spark"
        style={{ transform: `scaleX(${busy ? 0.85 : 0})`, transition: busy ? 'transform 6s cubic-bezier(0.1, 0.8, 0.2, 1)' : 'none' }} />
    </>
  );
}

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });
  return <motion.div aria-hidden="true" data-scroll-progress className="fixed inset-x-0 top-0 z-[60] h-1.5 origin-left bg-gradient-to-r from-flame to-crimson" style={{ scaleX }} />;
}
