import ContactForm from '@/components/ContactForm';
import { CodeWindowArt } from '@/components/art/Art';
import Scene3D from '@/components/three/Scene3D';
import { GlassCard, Reveal, SlantHeading } from '@/components/ui';
import { pageProps } from '@/lib/pageData';
import { safeUrl, whatsappUrl } from '@/lib/settings';

const line = 'inline-flex min-h-[44px] items-center break-all hover:text-crimson hover:underline';

export default function Contact({ settings }) {
  const c = settings.contact;
  const social = [['LinkedIn', c.linkedin], ['GitHub', c.github], ['Kaggle', c.kaggle]].map(([n, u]) => [n, safeUrl(u)]).filter(([, u]) => u);
  return (
    <div className="relative">
      <div aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-[39%] overflow-hidden opacity-45 lg:block" style={{ clipPath: 'polygon(0 0, 100% 0, 75% 100%, 0 100%)' }}>
        <div className="art-panel absolute inset-0"><span className="absolute left-[56%] top-[2%] aspect-square w-[60%] rounded-full bg-flame/50" /><CodeWindowArt className="absolute left-[9%] top-[22%] w-[86%]" /></div>
      </div>
      <div className="page lg:!pl-[38.7%]">
        <Scene3D variant="shapes" className="shapes !left-[64%]" />
        <SlantHeading>{settings.headings.contact}</SlantHeading>
        <div className="mt-9 grid gap-10 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
          <Reveal from="left" className="lg:pt-8">
            <dl className="space-y-4 text-[1.08rem] [&_dt]:font-semibold">
              {c.email && <div><dt>Email</dt><dd><a className={line} href={`mailto:${c.email}`}>{c.email}</a></dd></div>}
              {c.whatsapp && <div><dt>WhatsApp</dt><dd><a className={line} href={whatsappUrl(c.whatsapp)} target="_blank" rel="noopener noreferrer">{c.whatsapp}</a></dd></div>}
              {social.length > 0 && <div><dt>Profiles</dt><dd className="flex flex-wrap gap-x-5">{social.map(([n, u]) => <a key={n} className={line} href={u} target="_blank" rel="noopener noreferrer">{n}</a>)}</dd></div>}
              {c.location && <div><dt>Location</dt><dd className="mt-2">{c.location}</dd></div>}
            </dl>
          </Reveal>
          <Reveal from="right" delay={0.1} className="lg:-mt-2"><GlassCard pose={-5} max={4} className="p-6 md:p-8"><ContactForm email={c.email} /></GlassCard></Reveal>
        </div>
      </div>
    </div>
  );
}

Contact.title = (p) => p.settings.headings.contact;
export const getServerSideProps = pageProps();
