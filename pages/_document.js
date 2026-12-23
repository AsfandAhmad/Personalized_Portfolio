import { Html, Head, Main, NextScript } from 'next/document';

// Runs before paint so the loading screen never flashes for returning visitors.
const skipLoader = "try{if(sessionStorage.getItem('loaded'))document.documentElement.dataset.loaded='1'}catch(e){}";

export default function Document() {
  return (
    <Html lang="en">
      <Head />
      <body>
        <script dangerouslySetInnerHTML={{ __html: skipLoader }} />
        <noscript><style dangerouslySetInnerHTML={{ __html: '.loader{display:none}[style*="opacity:0"]{opacity:1!important;transform:none!important}h1{clip-path:none!important}' }} /></noscript>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
