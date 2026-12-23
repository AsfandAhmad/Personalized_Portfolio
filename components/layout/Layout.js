import Head from 'next/head';
import Link from 'next/link';
import { useMemo } from 'react';
import { resolveTheme, themeCss } from '@/lib/settings';
import ChatbotEnhanced from '@/components/ChatbotEnhanced';
import { SiteProvider } from './SiteContext';
import InstallApp from './InstallApp';
import { links, MobileTabs, SideNav, TopBar } from './Nav';
import { Loader, PageWipe, ScrollProgress } from './Progress';

export default function Layout({ about, settings, title, children }) {
  const site = useMemo(() => ({ about, settings, theme: resolveTheme(settings.theme).hex }), [about, settings]);
  const name = about.name || 'Asfand Ahmed';
  const fullTitle = title ? `${title} | ${name}` : `${name} | ${about.title || 'Portfolio'}`;
  return (
    <SiteProvider value={site}>
      <Head>
        <title>{fullTitle}</title>
        <meta name="theme-color" content={site.theme.accent} />
        <meta name="description" key="description" content={about.tagline || ''} />
        <meta property="og:title" content={fullTitle} />
        <meta property="og:description" content={about.tagline || ''} />
        <meta property="og:type" content="website" />
        <style key="theme" dangerouslySetInnerHTML={{ __html: themeCss(settings.theme) }} />
      </Head>
      <Loader enabled={settings.motion.loader} name={name} />
      <PageWipe enabled={settings.motion.wipe} />
      <ScrollProgress />
      <a href="#content" className="fixed left-4 top-3 z-[70] -translate-y-24 rounded bg-crimson px-4 py-3 font-semibold text-white focus:translate-y-0">Skip to content</a>
      <div className="aurora" aria-hidden="true"><i /><i /><i /></div>
      <div className="relative overflow-x-clip">
        <TopBar logo={settings.headings.logo} tagline={settings.headings.tagline} />
        <SideNav />
        <main id="content" tabIndex={-1} className="outline-none">{children}</main>
        <footer className="site-footer relative mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-4 px-5 text-[0.95rem] text-ink md:px-9 lg:pl-[192px]">
          <span>© {new Date().getFullYear()} {name}.</span>
          {links.slice(1).map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center hover:text-crimson hover:underline">{l.name}</Link>
          ))}
          <InstallApp />
          <Link href="/admin" aria-label="Admin" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-ink/50">·</Link>
        </footer>
      </div>
      <MobileTabs />
      <ChatbotEnhanced />
    </SiteProvider>
  );
}
