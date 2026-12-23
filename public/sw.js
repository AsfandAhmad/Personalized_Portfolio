/* Offline support. Registered as /sw.js?v=<build id>, one cache per build. */
const PREFIX = 'portfolio-';
const CACHE = PREFIX + (new URL(self.location).searchParams.get('v') || 'dev');
const OFFLINE = '/offline';
const PAGES = [OFFLINE, '/'];
const SHELL = [...PAGES, '/favicon.svg', '/manifest.json', '/icons/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    // Those pages also need their own styles, fonts and scripts.
    const html = (await Promise.all(PAGES.map(async (p) => (await cache.match(p)).text()))).join('');
    const assets = [...new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) || [])];
    await cache.addAll(assets);
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

const save = async (request, response) => {
  if (response.ok && response.type === 'basic' && !response.redirected) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone()).catch(() => {}); // storage may be full
  }
  return response;
};

const staticFile = async (request) => (await caches.match(request)) || save(request, await fetch(request));

// Content for links followed inside the site: live when online, last copy when not.
const pageData = async (request) => {
  try {
    return await save(request, await fetch(request));
  } catch {
    return (await caches.match(request)) || Response.error();
  }
};

// Always the live page when online; the last visited copy, then the offline page, when not.
const page = async (request) => {
  try {
    return await save(request, await fetch(request));
  } catch {
    return (await caches.match(request, { ignoreSearch: true })) || caches.match(OFFLINE);
  }
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Admin, login, chat and every other API call never touch the cache.
  if (url.pathname.startsWith('/api/') || url.pathname === '/admin' || url.pathname.startsWith('/admin/')) return;

  if (request.mode === 'navigate') event.respondWith(page(request));
  else if (url.pathname.startsWith('/_next/data/')) event.respondWith(pageData(request));
  else if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/') || (SHELL.includes(url.pathname) && !PAGES.includes(url.pathname))) event.respondWith(staticFile(request));
});
