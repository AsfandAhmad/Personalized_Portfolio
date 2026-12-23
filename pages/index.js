import { useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { motion, useScroll, useTransform } from 'framer-motion';
import Hero from '@/components/Hero';
import ProjectCard from '@/components/ProjectCard';
import { links } from '@/components/layout/Nav';
import { Button, Reveal, useRichMotion } from '@/components/ui';
import { pageProps } from '@/lib/pageData';

/** Big outlined words that slide sideways as the page scrolls. */
function ScrollWords({ children }) {
  const ref = useRef(null);
  const rich = useRichMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const x = useTransform(scrollYProgress, [0, 1], rich ? ['12%', '-28%'] : ['0%', '0%']);
  return (
    <div ref={ref} className="overflow-hidden" aria-hidden="true">
      <motion.p style={{ x }} className="h-display whitespace-nowrap text-[clamp(4rem,13vw,12rem)] text-flame/20">{children}</motion.p>
    </div>
  );
}

export default function Home({ about, settings, projects, skills }) {
  const router = useRouter();

  // Links to the old one-page site (/#about) go to the matching page.
  useEffect(() => {
    const target = `/${window.location.hash.slice(1)}`;
    if (target !== '/' && links.some((l) => l.href === target)) router.replace(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const featured = projects.filter((p) => p.featured);
  const shown = (featured.length ? featured : projects).slice(0, 3);
  const names = skills.map((s) => s.name);

  return (
    <>
      <Hero about={about} stats={settings.stats} />

      <section aria-label="Skills" className="relative z-10 -rotate-1 scale-[1.02] overflow-hidden bg-gradient-to-r from-ember to-crimson py-4">
        <div className="marquee">
          {[false, true].map((copy) => (
            <ul key={String(copy)} aria-hidden={copy || undefined} className="flex flex-wrap motion-safe:flex-nowrap">
              {names.map((n) => <li key={n} className="h-display whitespace-nowrap px-6 text-[1.8rem] text-white">{n}</li>)}
            </ul>
          ))}
        </div>
      </section>

      <section className="page !pt-20" aria-labelledby="featured">
        <ScrollWords>{settings.headings.projects} {settings.headings.projects} {settings.headings.projects}</ScrollWords>
        <Reveal from="left" className="relative -mt-8 lg:-mt-16"><h2 id="featured" className="h-display text-[clamp(2.4rem,6vw,4.6rem)]">Featured projects</h2></Reveal>
        <div className="mt-8 grid gap-7 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((p, i) => <Reveal key={p.id} from="flip" delay={i * 0.12} className="h-full"><ProjectCard project={p} index={i} /></Reveal>)}
        </div>
        <Reveal className="mt-14 flex flex-wrap items-center justify-between gap-6">
          <p className="h-display text-[clamp(2.2rem,5vw,4rem)]">{settings.headings.contact}</p>
          <div className="flex flex-wrap gap-4 pl-1.5"><Button href="/projects" variant="ghost">All projects</Button><Button href="/contact">Hire me</Button></div>
        </Reveal>
      </section>
    </>
  );
}

export const getServerSideProps = pageProps('projects', 'skills');
