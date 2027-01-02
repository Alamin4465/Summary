// ============================================
// sw.js — Service Worker (Crash-Safe Offline)
// ============================================

const CACHE_VERSION = 'v23';
const CACHE_NAME = 'expense-tracker-' + CACHE_VERSION;

const LOCAL_ASSETS = [
  './features.js',
  './',
  './index.html',
  './login.html',
  './style.css',
  './login.css',
  './utils.js',
  './main.js',
  './dashboard.js',
  './monthday.js',
  './from.js',
  './transactionfrom.js',
  './proflie.js',
  './auth.js',
  './manifest.json',
  './Image.png',
  './firebase-config.js'
];

const CDN_ASSETS = [
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js',
  'https://cdn.jsdelivr.net/npm/apexcharts@3.44.0/dist/apexcharts.min.js',
  'https://cdn.jsdelivr.net/npm/chartjs-plugin-annotation@3.0.1/dist/chartjs-plugin-annotation.min.js',
  'https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2.2.0/dist/chartjs-plugin-datalabels.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-solid-900.woff2',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-regular-400.woff2',
  'https://www.gstatic.com/firebasejs/9.22.2/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/9.22.2/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore-compat.js'
];

// এগুলো ছাড়া অ্যাপ চলে না; একটাও না এলে পুরনো cache-ই থেকে যাবে
const REQUIRED = [
  './index.html',
  './style.css',
  './utils.js',
  './main.js',
  './monthday.js',
  './from.js',
  './dashboard.js',
  './proflie.js',
  './transactionfrom.js',
  './firebase-config.js',
  ...CDN_ASSETS.filter(u => u.includes('firebasejs'))
];

async function preCache(cache, urls) {
  const results = await Promise.allSettled(
    urls.map(url => cache.add(new Request(url, { cache: 'reload' })))
  );
  const failed = urls.filter((_, i) => results[i].status === 'rejected');
  failed.forEach(url => console.warn('⚠️ Cache skip:', url));
  if (failed.some(url => REQUIRED.includes(url))) {
    throw new Error('জরুরি ফাইল cache হয়নি');
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => preCache(cache, [...LOCAL_ASSETS, ...CDN_ASSETS]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => {
          console.log('🗑️ Removing:', k);
          return caches.delete(k);
        })
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Firebase API — সবসময় network (Firestore নিজেই offline cache করে)
  if (
    url.hostname.includes('firestore.googleapis.com') ||
    url.hostname.includes('identitytoolkit.googleapis.com') ||
    url.hostname.includes('securetoken.googleapis.com') ||
    url.hostname.includes('firebaseinstallations.googleapis.com')
  ) return;

  // সব ফাইল — আগে cache থেকে (সাথে সাথে খোলে), পেছনে network থেকে আপডেট
  const isPage = req.mode === 'navigate';

  const network = fetch(req).then(async res => {
    if (res && res.ok && !res.redirected) {
      const clone = res.clone();
      const cache = await caches.open(CACHE_NAME);
      await cache.put(req, clone).catch(() => {});
    }
    return res;
  }).catch(() => null);

  event.waitUntil(network);

  event.respondWith((async () => {
    // style.css?v=17.3-এর মতো লিংকও যেন অফলাইনে মেলে
    const sameOrigin = new URL(req.url).origin === self.location.origin;
    const cached = await caches.match(req) ||
      (sameOrigin ? await caches.match(req, { ignoreSearch: true }) : undefined);
    if (cached) return cached;

    const res = await network;
    if (res) return res;

    if (isPage) {
      const fallback = await caches.match('./index.html');
      if (fallback) return fallback;
    }
    return new Response('অফলাইন', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  })());
});
