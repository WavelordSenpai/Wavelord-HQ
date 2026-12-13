/* WAVELORD sw.js - NEVER cache functions */
const CACHE_NAME = 'wavelord-hq-v2.1.0';
const SHELL = [
  './',
  './index.html',
  './portfolio.html',
  './blessings.html',
  './manifest.json',
  './css/theme.css',
  './css/home.css',
  './css/portfolio.css',
  './css/blessings.css',
  './css/buddy.css',
  './js/admin.js',
  './js/buddy.js',
  './js/portfolio.js',
  './js/blessings.js',
  './js/errorLogger.js',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  if (url.pathname.includes('/.netlify/functions/') || url.pathname.startsWith('/api/')) return; // never cache functions

  if (url.pathname.endsWith('manifest.json') || url.pathname.includes('icon-')) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return; // network-first
  }

  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});