// Keeps the Gym log working with no signal: the app's own files are kept on the phone. No data passes through here.
// v26 (24/12/2026): what he presses in Food goes to the computer by itself, with the same link (sync.js, food/food-join.js). v25 (24/12/2026): the computer and its calendar follow his days (sync.js), 30/12 and 04/01 start at 16:30, and after week 13 the weeks 10 to 13 come again (gym-plan.js, gym-fill.js). v24.1 (24/12/2026): the alarm between sets (rest.js); the front page says when a session was not sent and the link is missing. v24 (24/12/2026): his own exercises, days and times (exercises.js, days.js, edit.js) and Food (food.html and the folder food). v23 (24/12/2026): a second tap in the same place does nothing more (doublepress.js). v22 (24/12/2026): the whole session as one list (his pick of 23/12/2026), one page; app.js is gone, style.css, engine.js, view.js and ui.js are new. v19 to v21 (23/12/2026): two open pages no longer wipe each other's day; the send line no longer claims the PC has a session. v18 (19/12/2026): plain words on the send box (no "Connect to the PC" or "Link from the PC"). v17 (19/12/2026): finished sessions are sent to the PC by themselves (sync.js). v13 (18/12/2026): dumbbell icon (new file names so the old icon is not reused), solid top bar, bike boxes level. v10 (18/12/2026): his equipment numbers are set by default (handle 5 kg, heaviest dumbbell 50 kg, cable notch 2.5 kg). v9 (17/12/2026): design pass (one colour set on both pages, bigger numbers, sticky Save, equipment settings, cable notch button). v8 (18/12/2026): the session page says in plain words what each choice means. v7 (18/12/2026): an installed older copy now updates itself on its first open. The new worker takes over, then reloads the open page(s) (the old app.js has no reload of its own).
// Pages are fetched from the network first (revalidated, so the 10-minute cache of the website does not hold the old plan), the saved copy is the fallback when there is no signal.
var CACHE = 'gym-log-v26';
var FILES = ['./', 'index.html', 'gym-session.html', 'style.css', 'doublepress.js', 'gym-plan.js', 'gym-fill.js', 'sync.js', 'exercises.js', 'days.js', 'rest.js', 'engine.js', 'view.js', 'edit.js', 'ui.js', 'food.html', 'food/food.css', 'food/food-rules.js', 'food/food-examples.js', 'food/food-sheets.js', 'food/food-join.js', 'food/food-data.js', 'food/food.js', 'food/food-more.js', 'food/foods.json', 'food/meals.json', 'manifest.webmanifest', 'icon-dumbbell.svg', 'icon-dumbbell-32.png', 'icon-dumbbell-180.png', 'icon-dumbbell-192.png', 'icon-dumbbell-512.png', 'icon-dumbbell-maskable-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) {
  var older = ks.filter(function (k) { return k !== CACHE; }); // an older copy was installed: its open pages must be reloaded
  return Promise.all(older.map(function (k) { return caches.delete(k); })).then(function () { return self.clients.claim(); }).then(function () {
    if (!older.length) return;
    // not waited for: the reload is fetched through this worker, which cannot answer until activation has finished
    self.clients.matchAll({ type: 'window' }).then(function (cs) { cs.forEach(function (c) { c.navigate(c.url).catch(function () {}); }); });
  }); })); });
// network first (fresh files whenever there is signal), the saved copy after 4 seconds or with no signal
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    var net = fetch(e.request, { cache: 'no-cache' }).then(function (r) { if (r && r.ok) c.put(e.request, r.clone()); return r; });
    var saved = function () { return c.match(e.request, { ignoreSearch: true }); };
    var timer = new Promise(function (res) { setTimeout(function () { saved().then(function (h) { if (h) res(h); }); }, 4000); });
    return Promise.race([net.catch(function () { return saved().then(function (h) { return h || net; }); }), timer]);
  }));
});
