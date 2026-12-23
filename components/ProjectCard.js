import Image from 'next/image';
import Link from 'next/link';
import { FaExternalLinkAlt, FaGithub } from 'react-icons/fa';
import { GlassCard } from '@/components/ui';
import { ProjectArt } from '@/components/art/Art';
import { realImage, realLink } from '@/lib/format';

export default function ProjectCard({ project, index }) {
  const image = realImage(project.image_url);
  const links = [
    [realLink(project.live_url), 'live demo', FaExternalLinkAlt],
    [realLink(project.github_url), 'source code', FaGithub],
  ].filter(([href]) => href);
  return (
    <GlassCard plate={false} className="group overflow-hidden transition-shadow duration-300 hover:shadow-2xl">
      <div className="relative aspect-[2/1] overflow-hidden">
        {image
          ? <Image src={image} alt="" fill sizes="(min-width: 768px) 420px, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-110" />
          : <ProjectArt index={index} className="h-full w-full transition-transform duration-700 group-hover:scale-110" />}
      </div>
      <div className="relative -mt-5 rounded-t-[22px] bg-white px-6 pb-6 pt-6">
        <h2 className="h-card text-[1.8rem]">
          <Link href={`/project/${project.id}`} className="after:absolute after:inset-0 after:-top-[400px] after:content-[''] group-hover:text-crimson">{project.title}</Link>
        </h2>
        <p className="prose-body mt-1.5 line-clamp-2 min-h-[3.2em] text-[1.02rem]">{project.description}</p>
        <div className="mt-2 flex min-h-[44px] items-center justify-between gap-3">
          <p className="text-[0.98rem] font-semibold text-crimson">{(project.technologies || []).slice(0, 3).join(', ')}</p>
          <div className="relative z-10 flex">
            {links.map(([href, label, Icon]) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${project.title} ${label}`} className="flex h-11 w-11 items-center justify-center text-ink hover:text-crimson"><Icon size={18} /></a>
            ))}
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
