import Head from 'next/head';
import { AnimeAvatar } from '@/components/art/Art';
import { Button } from '@/components/ui';

export default function Offline() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <Head><title>You are offline</title><meta name="robots" content="noindex" /></Head>
      <div>
        <AnimeAvatar className="mx-auto h-32 w-32 rounded-[30px] shadow-xl" />
        <h1 className="h-display mt-8 text-[clamp(2.6rem,9vw,5rem)]">You are offline</h1>
        <p className="mb-7 mt-3 text-[1.15rem]">Pages you opened recently may still work. Reconnect to see the rest.</p>
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </div>
    </main>
  );
}
