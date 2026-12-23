import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Scene3D from '@/components/three/Scene3D';
import { GlassCard, ProgressBar, Reveal, SlantHeading } from '@/components/ui';
import { pageProps } from '@/lib/pageData';

/** One card per category. Small tool and leadership groups share a card, and
 *  single skills still being learned go to the strip below, as in the design. */
function groupSkills(skills) {
  const byCategory = {};
  skills.forEach((s) => { (byCategory[s.category || 'Other'] ||= []).push(s); });
  const learning = [];
  let cards = Object.entries(byCategory).filter(([, list]) => {
    if (list.length === 1 && list[0].level < 50) { learning.push(list[0]); return false; }
    return true;
  });
  const tools = byCategory.Tools;
  const lead = byCategory.Leadership;
  if (tools && lead && tools.length + lead.length <= 5) {
    cards = cards.filter(([c]) => c !== 'Leadership').map(([c, l]) => (c === 'Tools' ? ['Tools & leadership', [...tools, ...lead]] : [c, l]));
  }
  return { cards, learning };
}

export default function Skills({ settings, skills }) {
  const [filter, setFilter] = useState('All');
  const categories = ['All', ...new Set(skills.map((s) => s.category || 'Other'))];
  const all = groupSkills(skills);
  const cards = filter === 'All' ? all.cards : [[filter, skills.filter((s) => (s.category || 'Other') === filter)]];
  const mastering = settings.mastering.filter(Boolean);
  const cols = cards.length >= 4 ? 'xl:grid-cols-4' : cards.length === 3 ? 'xl:grid-cols-3' : '';
  return (
    <div className="page">
      <Scene3D variant="shapes" className="shapes" />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-10">
        <SlantHeading>{settings.headings.skills}</SlantHeading>
        <div role="group" aria-label="Filter skills" className="flex flex-wrap gap-x-5 lg:mt-14 lg:flex-1 lg:justify-between">
          {categories.map((c) => (
            <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)}
              className={`relative min-h-[44px] min-w-[44px] font-display text-[1.35rem] font-bold lg:text-[1.15rem] xl:text-[1.35rem] ${filter === c ? 'text-crimson' : 'text-ink hover:text-crimson'}`}>
              {c}
              {filter === c && <motion.span layoutId="skill-tab" className="absolute inset-x-1 bottom-1 h-1 bg-crimson" />}
            </button>
          ))}
        </div>
      </div>

      <div className={`mt-9 grid gap-7 md:grid-cols-2 lg:mt-14 xl:gap-y-16 ${cols}`}>
        <AnimatePresence mode="popLayout" initial={false}>
          {cards.map(([name, list], i) => (
            <motion.div key={name} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.35 }}>
              <div className={`h-full ${i % 2 && cards.length > 1 ? 'xl:translate-y-10' : ''}`}><Reveal from="flip" delay={i * 0.1} className="h-full">
                <GlassCard pose={[6, 2, -2, -6][i % 4]} className="p-6 lg:min-h-[380px]">
                  <h2 className="h-card text-[1.9rem]">{name}</h2>
                  <ul className="mt-4 space-y-4">
                    {list.map((s, j) => (
                      <li key={s.id || s.name}>
                        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[1.05rem]"><span className="min-w-0">{s.name}</span><span className="shrink-0 font-semibold">{s.level}%</span></div>
                        <ProgressBar value={s.level} label={s.name} delay={0.2 + j * 0.08} />
                      </li>
                    ))}
                  </ul>
                </GlassCard>
              </Reveal></div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filter === 'All' && (all.learning.length > 0 || mastering.length > 0) && (
        <Reveal className="mt-10 lg:mt-20">
          <div className="space-y-1 rounded-[22px] border border-flame/40 bg-orange-100/80 px-6 py-4 text-[1.05rem]">
            {all.learning.map((s) => <p key={s.name}>{s.name}: {s.level}%, actively learning</p>)}
            {mastering.length > 0 && <p><strong className="font-semibold">Currently mastering:</strong> {mastering.join(' · ')}</p>}
          </div>
        </Reveal>
      )}
    </div>
  );
}

Skills.title = (p) => p.settings.headings.skills;
export const getServerSideProps = pageProps('skills');
