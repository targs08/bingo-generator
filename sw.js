// Офлайн-режим: сначала сеть (чтобы обновления приходили сразу), без сети — кеш.
const CACHE = 'bingo-v1';
const FILES = ['./', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!isFont && url.origin !== location.origin) return;
  e.respondWith(isFont ? cacheFirst(e) : networkFirst(e));
});

async function fetchAndStore(e) {
  const response = await fetch(e.request);
  // opaque — таблица стилей Google Fonts, загруженная без CORS
  if (response.ok || response.type === 'opaque') {
    const copy = response.clone();
    e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy)));
  }
  return response;
}

async function cacheFirst(e) {
  return await caches.match(e.request) || fetchAndStore(e);
}

async function networkFirst(e) {
  try {
    return await fetchAndStore(e);
  } catch (error) {
    const cached = await caches.match(e.request, { ignoreSearch: true });
    if (cached) return cached;
    throw error;
  }
}
