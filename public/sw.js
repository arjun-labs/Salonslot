'use strict';
/* ऐप की तरह खुलने के लिए: पेज का ढाँचा फोन में रखा जाता है, पर ऑर्डर और मेन्यू हमेशा इंटरनेट से ताज़ा आते हैं */
const V = 'thali-v4';
const SHELL = ['/app', '/login', '/style.css', '/i18n.js', '/common.js', '/app.js', '/login.js', '/icon-512.png', '/thali.svg', '/dish.svg', '/offline.html'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/photo/')) return;
  /* पहले इंटरनेट, न मिले तो फोन में रखा हुआ */
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && SHELL.includes(u.pathname)) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('/offline.html') : Response.error())));
});
