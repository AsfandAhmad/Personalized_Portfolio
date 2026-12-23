import { useRef } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { FaDownload } from 'react-icons/fa';
import { ServerArt } from '@/components/art/Art';
import Scene3D from '@/components/three/Scene3D';
import { Button, GlassCard, Reveal, SlantHeading } from '@/components/ui';
import { dateRange } from '@/lib/format';
import { pageProps } from '@/lib/pageData';
import { getPrimaryResumeUrl, parseResumeEntries } from '@/lib/resumes';

export default function Resume({ about, settings, experience }) {
  const list = useRef(null);
  const { scrollYProgress } = useScroll({ target: list, offset: ['start 85%', 'end 75%'] });
  const drawn = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const items = [
    ...settings.education.map((e) => ({ title: [e.title, e.institution].filter(Boolean).join(', '), when: e.status, text: e.description })),
    ...experience.map((e) => ({ title: [e.title, e.company].filter(Boolean).join(', '), when: dateRange(e), text: e.description })),
  ];
  const saved = parseResumeEntries(about.resume_url);
  const files = saved.length ? saved : [{ url: getPrimaryResumeUrl(''), title: 'Resume' }];
  return (
    <div className="page">
      <SlantHeading>{settings.headings.resume}</SlantHeading>
      <div className="mt-9 grid gap-10 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-12">
        <div ref={list} className="relative pl-6 lg:pl-14">
          <div aria-hidden="true" className="absolute bottom-0 left-0 top-3 w-[5px] origin-top bg-crimson/20 lg:left-5 lg:rotate-[1.5deg] xl:left-7 xl:rotate-[4deg]">
            <motion.div style={{ scaleY: drawn }} className="h-full w-full origin-top bg-gradient-to-b from-flame to-crimson" />
          </div>
          <ol className="relative space-y-8">
            {items.map((item, i) => (
              <li key={`${item.title}-${i}`} className={['', 'lg:translate-x-6', 'lg:translate-x-12'][i % 3]}>
                <Reveal from={i % 2 ? "right" : "left"} className="lg:mr-12">
                  <GlassCard pose={2} max={5} className="p-6 md:p-7">
                    <h2 className="h-card text-[1.7rem] md:text-[2rem]">{item.title}</h2>
                    {item.when && <p className="mt-1.5 text-[1.1rem] font-semibold text-crimson">{item.when}</p>}
                    <p className="prose-body mt-1.5 text-[1.06rem]">{item.text}</p>
                  </GlassCard>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <Reveal from="right">
            <div className="art-panel relative h-[300px] overflow-hidden lg:h-[500px]" style={{ clipPath: 'polygon(14% 0, 100% 0, 86% 100%, 0 100%)' }}>
              <span aria-hidden="true" className="absolute -right-[12%] top-[2%] aspect-square w-[70%] rounded-full bg-flame/50" />
              <Scene3D variant="servers" className="absolute inset-0"><ServerArt className="absolute left-1/2 top-1/2 h-[84%] -translate-x-1/2 -translate-y-1/2" /></Scene3D>
            </div>
          </Reveal>
          <div className="mt-7 space-y-5 pl-1.5">
            {files.map((f, i) => (
              <div key={`${f.url}-${i}`}>
                <Button href={f.url} variant={i ? 'dark' : 'solid'}><FaDownload aria-hidden="true" size={15} /> {i || files.length > 1 ? f.title : 'Download resume'}</Button>
                {f.description && <p className="mt-2 text-[0.98rem]">{f.description}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

Resume.title = (p) => p.settings.headings.resume;
export const getServerSideProps = pageProps('experience');
