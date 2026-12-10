// ============================================
// sw.js — Service Worker (Full + Crash-Safe Offline)
// ============================================

const CACHE_VERSION = 'v6';
const CACHE_NAME = 'expense-tracker-' + CACHE_VERSION;

// 📦 আপনার সব local ফাইল (আগের মতোই)
const LOCAL_ASSETS = [
  './',
  './index.html',
  './login.html',
  './style.css',
  './login.css',
  './main.js',
  './dashboard.js',
  './monthday.js',
  './from.js',
  './transactionfrom.js',
  './proflie.js',
  './auth.js',
  './manifest.json',
  './Image.png',
  './firebase-config.js'   // ⚠️ এটা critical — offline-এ firebase load হবে এর থেকে
];

// 📦 CDN assets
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


// ============================================
// 🛡️ Crash-safe per-file caching
// --------------------------------------------
// cache.addAll() atomically কাজ করে — একটাও 404 হলে সব fail।
// তাই individually cache করি, fail হলে শুধু warning।
// ============================================
async function preCache(cache, urls) {
  const results = await Promise.allSettled(
    urls.map(url =>
      cache.add(new Request(url, { cache: 'reload' }))
        .catch(err => {
          console.warn('⚠️ Cache skip:', url, '→', err.message);
          throw err;
        })
    )
  );
  const ok = results.filter(r => r.status === 'fulfilled').length;
  const fail = results.length - ok;
  console.log(`📦 Cached ${ok}/${urls.length} (failed: ${fail})`);
}


// ============================================
// INSTALL — সব ফাইল cache করি
// ============================================
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async (cache) => {
        await preCache(cache, LOCAL_ASSETS);
        await preCache(cache, CDN_ASSETS);
      })
      .then(() => self.skipWaiting())
      .catch(err => console.error('❌ Install error:', err))
  );
});


// ============================================
// ACTIVATE — পুরনো cache মুছি
// ============================================
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => {
          console.log('🗑️ Removing old cache:', k);
          return caches.delete(k);
        })
      ))
      .then(() => self.clients.claim())
  );
});


// ============================================
// FETCH — strategy per request type
// ============================================
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // ⛔ শুধু GET handle করি
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // ⛔ Firebase API — সবসময় network (Firestore নিজেই offline cache করে)
  if (
    url.hostname.includes('firestore.googleapis.com') ||
    url.hostname.includes('identitytoolkit.googleapis.com') ||
    url.hostname.includes('securetoken.googleapis.com') ||
    url.hostname.includes('firebaseinstallations.googleapis.com')
  ) return;

  // 🌐 Navigation (HTML) — network-first, offline হলে cached page বা index.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          const fallback = await caches.match('./index.html');
          if (fallback) return fallback;
          return new Response('অফলাইন — ইন্টারনেট সংযোগ নেই', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        })
    );
    return;
  }

  // 🔥 firebase-config.js — network-first (config update ধরা পড়বে)
  if (url.pathname.endsWith('firebase-config.js')) {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // 🎨 বাকি সব — stale-while-revalidate
  event.respondWith(
    caches.match(req).then(cached => {
      const fetchPromise = fetch(req)
        .then(res => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then(c => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => null);

      return cached || fetchPromise.then(res => res || new Response('', { status: 503 }));
    })
  );
});