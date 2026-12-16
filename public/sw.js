/**
 * Maison Zeyna — service worker.
 *
 * Goal: the shop can open the app and keep working when the connection drops.
 *
 * Strategy differs by request kind, because getting this wrong is how a PWA
 * ends up serving a stale build forever:
 *   - navigations  → network first, falling back to the cached shell offline;
 *   - hashed build assets → cache first, they never change under a given name;
 *   - everything else (API calls, images) → straight to the network.
 */

const VERSION = 'v4';
const SHELL_CACHE = `maison-zeyna-shell-${VERSION}`;
const ASSET_CACHE = `maison-zeyna-assets-${VERSION}`;
// Unversioned: photos stay on the device across app updates.
const PHOTO_CACHE = 'maison-zeyna-photos';

const SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      // One missing file must not abort the whole install, so each entry is
      // cached independently.
      .then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([SHELL_CACHE, ASSET_CACHE, PHOTO_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => !keep.has(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Catalogue photos: every file name is unique, so once a photo is on the
  // device it never needs downloading again. Re-fetching them on every visit
  // used up the Supabase free plan's monthly transfer quota.
  if (url.hostname.endsWith('.supabase.co') && url.pathname.startsWith('/storage/v1/object/public/')) {
    event.respondWith(
      caches.open(PHOTO_CACHE).then((cache) =>
        cache.match(url.href).then(
          (cached) =>
            cached ||
            // CORS mode gives a readable response; an opaque one would be
            // counted as several MB each against the device's storage quota.
            fetch(url.href, { mode: 'cors', credentials: 'omit' })
              .then((response) => {
                if (response.ok) cache.put(url.href, response.clone());
                return response;
              })
              .catch(() => fetch(request))
        )
      )
    );
    return;
  }

  if (url.origin !== self.location.origin) return; // let Supabase API calls through

  // Page loads: prefer the network so a new build is picked up immediately.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(SHELL_CACHE).then((cache) => cache.put('/index.html', copy));
          return response;
        })
        .catch(() => caches.match('/index.html').then((cached) => cached || Response.error()))
    );
    return;
  }

  // Build output is content-hashed, so a cache hit is always correct.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            const copy = response.clone();
            caches.open(ASSET_CACHE).then((cache) => cache.put(request, copy));
            return response;
          })
      )
    );
  }
});
