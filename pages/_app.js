import '@/styles/globals.css';
import Head from 'next/head';
import { MotionConfig } from 'framer-motion';
import { Barlow, Barlow_Condensed } from 'next/font/google';
import Layout from '@/components/layout/Layout';

const body = Barlow({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-body', display: 'swap' });
const display = Barlow_Condensed({ subsets: ['latin'], weight: ['700', '800'], style: ['normal', 'italic'], variable: '--font-display', display: 'swap' });

export default function App({ Component, pageProps }) {
  const page = <Component {...pageProps} />;
  return (
    <MotionConfig reducedMotion="user">
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="alternate icon" href="/favicon.ico" sizes="48x48" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      </Head>
      {/* On :root so portals and fixed layers inherit the fonts too. */}
      <style jsx global>{`:root { --font-body: ${body.style.fontFamily}; --font-display: ${display.style.fontFamily}; }`}</style>
      {pageProps.settings ? (
        <Layout about={pageProps.about} settings={pageProps.settings} title={Component.title?.(pageProps)}>{page}</Layout>
      ) : page}
    </MotionConfig>
  );
}
