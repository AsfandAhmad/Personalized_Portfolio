import Scene3D from '@/components/three/Scene3D';
import { GlassCard, Reveal, SlantHeading } from '@/components/ui';
import { monthYear, realLink } from '@/lib/format';
import { pageProps } from '@/lib/pageData';

export default function Certifications({ settings, certifications }) {
  return (
    <div className="page">
      <Scene3D variant="shapes" className="shapes" />
      <SlantHeading>{settings.headings.certifications}</SlantHeading>
      <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 xl:grid-cols-4">
        {certifications.map((c, i) => {
          const url = realLink(c.url);
          return (
            <li key={c.id || c.title}>
              <Reveal from="flip" delay={(i % 4) * 0.1} className="h-full">
                <GlassCard pose={[6, 2, -2, -6][i % 4]} className="flex flex-col p-6 transition-shadow duration-500 hover:shadow-[0_0_44px_rgb(var(--c-flame)/0.45)] lg:min-h-[200px]">
                  <h2 className="h-card text-[1.75rem]">{c.title}</h2>
                  <p className="prose-body mb-3 mt-1.5 text-[1.05rem]">{[c.issuer, monthYear(c.date)].filter(Boolean).join(', ')}</p>
                  {url && <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`View certificate: ${c.title}`} className="link mt-auto inline-flex min-h-[44px] items-center self-start text-[1.05rem]">View certificate</a>}
                </GlassCard>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

Certifications.title = (p) => p.settings.headings.certifications;
export const getServerSideProps = pageProps('certifications');
