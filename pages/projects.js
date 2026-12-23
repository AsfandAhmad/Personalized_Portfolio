import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import ProjectCard from '@/components/ProjectCard';
import Scene3D from '@/components/three/Scene3D';
import { Reveal, SlantHeading } from '@/components/ui';
import { pageProps } from '@/lib/pageData';

export default function Projects({ settings, projects }) {
  const [filter, setFilter] = useState('All');
  const uses = {};
  projects.forEach((p) => (p.technologies || []).forEach((t) => { uses[t] = (uses[t] || 0) + 1; }));
  const techs = Object.keys(uses).sort((a, b) => uses[b] - uses[a]).slice(0, 7);
  const shown = projects.map((p, i) => [p, i]).filter(([p]) => filter === 'All' || (p.technologies || []).includes(filter));
  return (
    <div className="page">
      <Scene3D variant="shapes" className="shapes" />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-10">
        <SlantHeading>{settings.headings.projects}</SlantHeading>
        <div role="group" aria-label="Filter projects by technology" className="flex flex-wrap gap-2.5 lg:mt-14">
          {['All', ...techs].map((t) => <button key={t} type="button" className="chip" aria-pressed={filter === t} onClick={() => setFilter(t)}>{t}</button>)}
        </div>
      </div>
      <div className="mt-9 grid gap-7 md:grid-cols-2 lg:mt-12 xl:grid-cols-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map(([p, i], n) => (
            <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.35 }}>
              <Reveal from="flip" delay={(n % 3) * 0.1} className="h-full"><ProjectCard project={p} index={i} /></Reveal>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

Projects.title = (p) => p.settings.headings.projects;
export const getServerSideProps = pageProps('projects');
