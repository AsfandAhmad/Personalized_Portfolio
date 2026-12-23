import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { FaDownload } from 'react-icons/fa';
import { Button, CountUp, GlassCard, useRichMotion } from '@/components/ui';
import { CodeWindowArt, NetworkArt } from '@/components/art/Art';
import Scene3D from '@/components/three/Scene3D';
import { getPrimaryResumeUrl } from '@/lib/resumes';

/** Moves with the cursor and drifts on scroll, each layer at its own speed. */
function Layer({ mouse, scroll, depth, drift = 0, className, children, style }) {
  const x = useTransform(mouse.x, (v) => v * depth);
  const y = useTransform([mouse.y, scroll], ([m, s]) => m * depth + s * drift);
  return <motion.div className={className} style={{ x, y, ...style }}>{children}</motion.div>;
}

export default function Hero({ about, stats }) {
  const ref = useRef(null);
  const rich = useRichMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const mouse = { x: useSpring(rawX, { stiffness: 60, damping: 18 }), y: useSpring(rawY, { stiffness: 60, damping: 18 }) };
  const { scrollYProgress: scroll } = useScroll({ target: ref, offset: ['start start', 'end start'] });

  useEffect(() => {
    if (!rich) { rawX.set(0); rawY.set(0); return undefined; }
    const move = (e) => { rawX.set(e.clientX / window.innerWidth - 0.5); rawY.set(e.clientY / window.innerHeight - 0.5); };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [rich, rawX, rawY]);

  const words = (about.name || 'Asfand Ahmed').split(' ');
  const longest = Math.max(...words.map((w) => w.length), 4);
  const layer = { mouse, scroll };
  const drift = rich ? 1 : 0;

  return (
    <section ref={ref} className="relative overflow-hidden lg:min-h-[max(100svh,680px)]">
      {/* Orange art panel */}
      <div className="hero-panel art-panel absolute inset-0 overflow-hidden">
        <Layer {...layer} depth={-20} drift={60 * drift} className="absolute -top-[4%] right-[3%] aspect-square w-[72%] rounded-full bg-flame/50 lg:w-[34%]" />
        <Scene3D variant="network" className="absolute inset-x-0 top-0 h-[62%] lg:inset-y-0 lg:left-[46%] lg:right-0 lg:h-full">
          <NetworkArt className="h-full w-full" />
        </Scene3D>
      </div>
      <Layer {...layer} depth={46} drift={-160 * drift} className="orb absolute right-[6%] top-[92px] h-24 w-24 lg:right-[7%] lg:top-[13%] lg:h-[150px] lg:w-[150px]" />
      <Layer {...layer} depth={-34} drift={-90 * drift} className="absolute left-[34%] top-[190px] w-[88%] lg:left-[54%] lg:top-[40%] lg:w-[36%]">
        <CodeWindowArt className="w-full" />
      </Layer>
      <svg aria-hidden="true" viewBox="0 0 40 40" className="absolute left-[56%] top-[10%] hidden w-9 fill-spark lg:block"><path d="M20 0q2 18 20 20-18 2-20 20-2-18-20-20 18-2 20-20z" /></svg>

      <div className="relative mx-auto flex max-w-[1440px] flex-col px-5 pb-10 pt-[96px] md:px-9 lg:min-h-[max(100svh,680px)] lg:justify-center lg:pb-14 lg:pl-[192px] lg:pr-[54px] lg:pt-[92px]">
        <Layer {...layer} depth={22} drift={-60 * drift} className="relative z-10 self-start">
          <h1 className="extruded origin-bottom-left -skew-y-[5deg] pt-[0.3em]"
            style={{ '--fit': `${(182 / longest).toFixed(1)}vw`, '--fit-lg': `${(98 / longest).toFixed(1)}vw` }} aria-label={about.name}>
            {words.map((w, i) => (
              <motion.span key={`${w}-${i}`} aria-hidden="true" className="block" initial={{ x: -120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.8, delay: 0.1 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}>{w}</motion.span>
            ))}
          </h1>
        </Layer>

        <div className="relative z-10 mt-5 grid gap-5 lg:mt-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.98fr)] lg:items-end lg:gap-12">
          <Layer {...layer} depth={10}>
            <GlassCard pose={2} className="px-5 py-5 md:px-8 md:py-7">
              <p className="h-card text-[1.8rem] md:text-[2.4rem]">{about.title}</p>
              <p className="prose-body mt-1.5 text-[1.05rem] md:text-[1.12rem]">{about.tagline}</p>
            </GlassCard>
          </Layer>
          <Layer {...layer} depth={-16}>
            <ul className="grid grid-cols-3 gap-3 md:gap-6">
              {stats.map((s, i) => (
                <li key={`${s.label}-${i}`} className={i % 3 === 1 ? 'lg:-translate-y-4' : i % 3 === 2 ? 'lg:-translate-y-8' : ''}>
                  <GlassCard pose={i % 3 === 2 ? -6 : 5} className="px-3.5 py-3 md:px-5 md:py-6 lg:px-3.5 xl:px-5">
                    <p className="h-card whitespace-nowrap text-[1.7rem] md:text-[2.7rem] lg:text-[2rem] xl:text-[2.7rem]"><CountUp value={s.value} /></p>
                    <p className="text-[0.98rem] text-ink">{s.label}</p>
                  </GlassCard>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3 pl-1.5">
              <Button href={getPrimaryResumeUrl(about.resume_url)}><FaDownload aria-hidden="true" size={15} /> Download resume</Button>
            </div>
          </Layer>
        </div>
      </div>
    </section>
  );
}
