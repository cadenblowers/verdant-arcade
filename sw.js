// Verdant Arcade service worker: lets Android/desktop Chrome install the site as an app.
// Network-first, so players always get the newest games; falls back to a cached copy offline.
const CACHE = "va-shell-v1";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(["/", "/index.html"])).catch(() => {})); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  if (r.mode === "navigate") e.respondWith(fetch(r).catch(() => caches.match("/index.html")));
});
