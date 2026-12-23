import Image from 'next/image';
import Link from 'next/link';
import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { FaArrowRight, FaExternalLinkAlt, FaGithub } from 'react-icons/fa';
import { CodeWindowArt, NetworkArt } from '@/components/art/Art';
import Scene3D from '@/components/three/Scene3D';
import { Button, GlassCard, Reveal, useRichMotion } from '@/components/ui';
import { cachePage, getSiteData } from '@/lib/pageData';
import { realImage, realLink } from '@/lib/format';

export default function ProjectDetail({ project, next }) {
  const banner = useRef(null);
  const rich = useRichMotion();
  const { scrollYProgress } = useScroll({ target: banner, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [0, rich ? 120 : 0]);
  const opacity = useTransform(scrollYProgress, [0, 1], [1, rich ? 0.25 : 1]);
  const image = realImage(project.image_url);
  const live = realLink(project.live_url);
  const code = realLink(project.github_url);
  const outcome = [project.impact, project.learnings].filter(Boolean);
  const cards = [
    ['What it does', <p key="d">{project.description}</p>],
    ['Stack', <p key="s">{(project.technologies || []).join(', ')}</p>],
    outcome.length && ['Impact and learnings', outcome.map((t) => <p key={t} className="mb-2">{t}</p>)],
  ].filter(Boolean);

  return (
    <>
      <section ref={banner} className="relative h-[460px] overflow-hidden" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 75%, 0 100%)' }}>
        <motion.div style={{ y, opacity }} className="art-panel absolute inset-0">
          {image ? <div className="banner-photo"><Image src={image} alt="" fill priority sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover" /></div> : (
            <>
              <span aria-hidden="true" className="absolute -top-[60%] right-[4%] aspect-square w-[40%] rounded-full bg-flame/50" />
              <Scene3D variant="network" className="absolute inset-0"><NetworkArt className="h-full w-full" /></Scene3D>
              <CodeWindowArt className="absolute left-[20%] top-[48%] w-[82%] lg:left-[32%] lg:w-[50%]" />
            </>
          )}
        </motion.div>
        <div className="absolute inset-x-0 bottom-[27%] mx-auto max-w-[1440px] px-5 md:px-9 lg:pl-[192px]">
          <motion.h1 initial={{ x: -80, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className={`h-display inline-block max-w-full break-words lg:max-w-[62%] ${project.title.length > 20 ? 'text-[clamp(2.3rem,5vw,4.4rem)]' : 'text-[clamp(2.9rem,9vw,7.6rem)]'}`}
            style={{ filter: 'drop-shadow(0 0 5px #ffedd5) drop-shadow(0 0 14px #ffedd5)' }}>{project.title}</motion.h1>
        </div>
      </section>
      <div className="page !pt-6">
        <div className="grid gap-8 md:grid-cols-2">
          {cards.map(([title, body], i) => (
            <Reveal key={title} from="flip" delay={i * 0.12} className={`h-full ${i === 2 ? 'md:col-span-2' : ''}`}>
              <GlassCard pose={[4, -4, 1][i]} max={i === 2 ? 4 : 10} className="p-7 "><h2 className="h-card mb-2 text-[1.9rem]">{title}</h2><div className={`prose-body text-[1.06rem] ${i === 2 ? 'gap-8 lg:columns-2' : ''}`}>{body}</div></GlassCard>
            </Reveal>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-5 pl-1.5">
          {live && <Button href={live}><FaExternalLinkAlt aria-hidden="true" size={14} /> Live demo</Button>}
          {code && <Button href={code} variant="dark"><FaGithub aria-hidden="true" /> View code</Button>}
          <Button href="/projects" variant="ghost">All projects</Button>
          {next && <Link href={`/project/${next.id}`} className="link inline-flex min-h-[44px] items-center gap-2 text-[1.1rem] lg:ml-auto">Next: {next.title} <FaArrowRight aria-hidden="true" size={13} /></Link>}
        </div>
      </div>
    </>
  );
}

ProjectDetail.title = (p) => p.project.title;

export async function getServerSideProps({ params, res }) {
  const { projects, ...site } = await getSiteData('projects');
  const i = projects.findIndex((p) => String(p.id) === params.id);
  if (i < 0) return { notFound: true };
  const next = projects.length > 1 ? projects[(i + 1) % projects.length] : null;
  cachePage(res);
  return { props: { ...site, project: projects[i], next: next && { id: next.id, title: next.title } } };
}
