const CACHE_NAME = 'qurani-ios-pwa-v15';
const STATIC_CACHE = 'qurani-static-v15';

const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/download.html',
  '/app.html',
  '/manifest.json',
  '/app-logo.png',
  '/icon.svg',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME && key !== STATIC_CACHE) {
            return caches.delete(key);
          }
          return null;
        })
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Never intercept binary downloads, checksums, or streaming Quran MP3 audio
  if (
    url.pathname.endsWith('.apk') ||
    url.pathname.endsWith('.sha256') ||
    url.pathname.endsWith('.zip') ||
    url.pathname.endsWith('.bat') ||
    url.pathname.endsWith('.ipa') ||
    url.hostname.includes('everyayah.com') ||
    url.hostname.includes('abacus.jasoncameron.dev')
  ) {
    return;
  }

  // Cache Google Fonts stylesheets & font files for crisp offline Arabic typography
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then((cache) =>
        cache.match(request).then(
          (cached) =>
            cached ||
            fetch(request).then((response) => {
              if (response && (response.status === 200 || response.type === 'opaque')) {
                cache.put(request, response.clone());
              }
              return response;
            })
        )
      )
    );
    return;
  }

  // Skip other cross-origin requests (e.g., QR image API)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Navigation requests (HTML): Network-first with fast offline fallback
  if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(request).then(
            (cached) =>
              cached ||
              (url.pathname.startsWith('/app')
                ? caches.match('/app.html')
                : url.pathname.startsWith('/download')
                ? caches.match('/download.html')
                : caches.match('/index.html'))
          )
        )
    );
    return;
  }

  // Static same-origin assets (JS, CSS, PNG, SVG): Stale-while-revalidate for instant iOS startup
  event.respondWith(
    caches.open(STATIC_CACHE).then((cache) =>
      cache.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    )
  );
});
