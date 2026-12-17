// Keeps the Gym log working with no signal: the app's own files are kept on the phone. No data passes through here.
// v6 (18/12/2026): the new programme (session page, plan, pre-fill) replaces the old plan; a new number here makes an installed copy fetch it all by itself.
var CACHE = 'gym-log-v6';
var FILES = ['./', 'index.html', 'app.js', 'gym-session.html', 'gym-plan.js', 'gym-fill.js', 'manifest.webmanifest', 'icon.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
// the saved copy first (opens instantly and offline), then a fresh copy in the background for next time
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(function (c) { return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(e.request).then(function (r) { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(function () { return hit; });
    return hit || net; }); }));
});
