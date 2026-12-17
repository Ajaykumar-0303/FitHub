// Keeps the Money Ledger app shell available offline. Private data is never cached here:
// it lives in the browser's own storage (after sign-in) and in the database.
const CACHE = "money-shell-v6";
const SHELL = ["/money/", "/money/manifest.webmanifest", "/money/icon-192.png", "/money/apple-touch-icon.png", "/money/jsQR.js", "/money/zbar.js", "/money/zbar.wasm"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith("/money/") || u.pathname.startsWith("/money/api/")) return;
  // newest copy when online, saved copy when offline
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request).then((m) => m || caches.match("/money/"))));
});
