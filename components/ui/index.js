import Link from 'next/link';
import Tilt from 'react-parallax-tilt';
import { animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

/** True only on large screens with a mouse and motion allowed. False on the server. */
export function useRichMotion() {
  const [rich, setRich] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const update = () => setRich(q.matches);
    update();
    q.addEventListener('change', update);
    return () => q.removeEventListener('change', update);
  }, []);
  return rich;
}

const ease = [0.22, 1, 0.36, 1];

/** Scroll-in animation. `from`: up | left | right | flip */
export function Reveal({ from = 'up', delay = 0, className = '', children, as = 'div' }) {
  const start = {
    up: { y: 50 }, left: { x: -60 }, right: { x: 60 }, flip: { y: 70, rotateX: -28, scale: 0.94 },
  }[from];
  const M = motion[as];
  return (
    <M
      className={className}
      style={{ transformPerspective: 1000 }}
      initial={{ opacity: 0, ...start }}
      whileInView={{ opacity: 1, x: 0, y: 0, rotateX: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, delay, ease }}
    >
      {children}
    </M>
  );
}

/** Frosted card. `pose` is its resting angle; it tilts up to 10 degrees to the cursor. */
export function GlassCard({ children, className = '', pose = 0, plate = true, max = 10, fill = true }) {
  const rich = useRichMotion();
  const full = fill ? 'h-full' : '';
  return (
    <div className={`pose ${full}`} style={{ '--pose': `${pose}deg` }}>
      <Tilt tiltEnable={rich} tiltMaxAngleX={max} tiltMaxAngleY={max} perspective={1100} transitionSpeed={900} className={full}>
        <div className={`${full} ${plate ? `plate ${pose < 0 ? 'plate-left' : ''}` : ''}`}>
          <div className={`glass ${full} ${className}`}>{children}</div>
        </div>
      </Tilt>
    </div>
  );
}

export function SlantHeading({ children, className = '' }) {
  return (
    <div className={`slant-title self-start ${className}`}>
      <motion.h1
        className="h-display"
        initial={{ clipPath: 'inset(-20% 110% -60% -10%)' }}
        animate={{ clipPath: 'inset(-20% -10% -60% -10%)' }}
        transition={{ duration: 0.7, delay: 0.1, ease }}
      >
        {children}
      </motion.h1>
    </div>
  );
}

export function Button({ href, variant = 'solid', size, className = '', children, ...props }) {
  const cls = `btn ${variant === 'dark' ? 'btn-dark' : variant === 'ghost' ? 'btn-ghost' : ''} ${size === 'sm' ? 'btn-sm' : ''} ${className}`;
  if (!href) return <button type="button" className={cls} {...props}>{children}</button>;
  if (href.startsWith('/') && !/\.\w+$/.test(href)) return <Link href={href} className={cls} {...props}>{children}</Link>;
  return <a href={href} target="_blank" rel="noopener noreferrer" className={cls} {...props}>{children}</a>;
}

/** Counts up to the first number inside text such as "30+" or "6 mo+". */
export function CountUp({ value }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const text = String(value ?? '');
  const match = /\d+/.exec(text);
  const target = match ? Number(match[0]) : 0;
  const [n, setN] = useState(target);
  useEffect(() => {
    if (!match || reduced || !seen) { setN(target); return undefined; }
    const run = animate(0, target, { duration: 1.3, ease, onUpdate: (v) => setN(Math.round(v)) });
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, target, reduced]);
  if (!match) return <span>{text}</span>;
  return (
    <span ref={ref}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{text.slice(0, match.index)}{n}{text.slice(match.index + match[0].length)}</span>
    </span>
  );
}

export function ProgressBar({ value, label, delay = 0 }) {
  const level = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={level} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-ink/15">
      <motion.div
        className="h-full origin-left rounded-full bg-gradient-to-r from-flame to-crimson"
        style={{ width: `${level}%` }}
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.1, delay, ease }}
      />
    </div>
  );
}
