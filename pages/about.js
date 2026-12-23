import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { FaDownload } from 'react-icons/fa';
import { AnimeAvatar } from '@/components/art/Art';
import Scene3D from '@/components/three/Scene3D';
import { Button, GlassCard, Reveal, SlantHeading, useRichMotion } from '@/components/ui';
import { pageProps } from '@/lib/pageData';
import { getPrimaryResumeUrl } from '@/lib/resumes';

function Photo({ src, name }) {
  const img = useRef(null);
  const [failed, setFailed] = useState(!src);
  // The image can fail before React attaches onError.
  useEffect(() => { if (img.current?.complete && !img.current.naturalWidth) setFailed(true); }, []);
  if (failed) return <AnimeAvatar title={`Illustration of ${name}`} className="h-full w-full object-cover" />;
  return <Image ref={img} src={src} alt={name} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-top" onError={() => setFailed(true)} />;
}

export default function About({ about, settings, skills }) {
  const rich = useRichMotion();
  const { scrollYProgress } = useScroll();
  const orbY = useTransform(scrollYProgress, [0, 1], [0, rich ? -140 : 0]);
  const { headline, tags } = settings.about;
  const shownTags = tags.length ? tags : [...new Set(skills.map((s) => s.category).filter(Boolean))].slice(0, 4);
  return (
    <div className="page">
      <Scene3D variant="shapes" className="shapes" />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.32fr)] lg:gap-14">
        <div>
          <SlantHeading>{settings.headings.about}</SlantHeading>
          <Reveal from="left" delay={0.15} className="mt-8 lg:mt-10">
            <GlassCard pose={6} className="p-6 md:p-8">
              <h2 className="h-card text-[1.9rem] md:text-[2.1rem]">{headline || `I'm ${about.name}`}</h2>
              <p className="prose-body mt-3 text-[1.1rem]">{(about.bio || '').replace(/\s+/g, ' ').trim()}</p>
              <ul className="mt-6 flex flex-wrap gap-2.5">{shownTags.map((t) => <li key={t} className="tag">{t}</li>)}</ul>
              <Button href={getPrimaryResumeUrl(about.resume_url)} size="sm" className="ml-1 mt-7"><FaDownload aria-hidden="true" size={14} /> Download resume</Button>
            </GlassCard>
          </Reveal>
        </div>
        <Reveal from="right" delay={0.1} className="relative lg:mt-6 lg:self-start">
          <div aria-hidden="true" className="absolute inset-0 translate-x-3 translate-y-5 rotate-[4deg] rounded-[34px] bg-crimson lg:translate-x-6 lg:translate-y-10" />
          <GlassCard pose={-7} plate={false} max={8} fill={false} className="!rounded-[34px] !border-0 !bg-white !bg-none p-2.5">
            <div className="art-panel relative aspect-square w-full overflow-hidden rounded-[26px] lg:aspect-[1/1.02]"><Photo src={about.photo_url} name={about.name} /></div>
          </GlassCard>
          <motion.div aria-hidden="true" style={{ y: orbY }} className="orb absolute -bottom-6 -left-3 h-24 w-24 lg:-left-[84px] lg:bottom-[12%] lg:h-[108px] lg:w-[108px]" />
        </Reveal>
      </div>
    </div>
  );
}

About.title = (p) => p.settings.headings.about;
export const getServerSideProps = pageProps('skills');
