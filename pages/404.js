import Head from 'next/head';
import { Button } from '@/components/ui';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <Head><title>Page not found</title></Head>
      <div><p className="extruded !text-[clamp(7rem,24vw,14rem)]" aria-hidden="true">404</p><h1 className="h-card mb-6 mt-6 text-[2rem]">This page does not exist</h1><Button href="/">Go home</Button></div>
    </main>
  );
}
