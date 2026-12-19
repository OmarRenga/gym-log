/* Gym log: a phone workout log for a home gym (front page, 18/12/2026).
   The front page opens today's session from the new programme (gym-session.html). The old 5-3-1 plan is gone from the front page; every workout logged
   with it stays on this phone (localStorage 'gym.v1', never changed here) and is listed under History, and "Send to PC" still shares the ones not yet sent.
   Everything stays on this phone until "Send to PC" shares a JSON file, which the owner's desktop app reads. No account, no server. */
(function () {
  'use strict';
  var OLD = 'gym.v1', NEW = 'ttc-gym-session-v1';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var ymd = function (d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var dmy = function (s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''; };
  var NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], DAYS = [1, 3, 4, 5];
  function read(k) { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } }
  // old workouts: read as they are (never rewritten except the "sent" marks)
  var S = read(OLD) || {}; S.sessions = S.sessions || []; S.sent = S.sent || {};
  function newStore() { var n = read(NEW) || {}; n.sessions = n.sessions || {}; n.sent = n.sent || {}; return n; }
  function saveOldSent() { try { var cur = read(OLD) || {}; cur.sent = S.sent; localStorage.setItem(OLD, JSON.stringify(Object.assign(cur, { sent: S.sent }))); } catch (e) { toast('Could not save on this phone (storage full?)'); } }
  function toast(t) { var el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = t; document.body.appendChild(el); setTimeout(function () { el.remove(); }, 3800); }

  var q = new URLSearchParams(location.search), view = q.get('v') === 'history' ? 'history' : 'today';
  // opening the app on a training day goes straight to that day's session; "?home=1" shows this page instead
  if (!q.get('home') && !q.get('v') && DAYS.indexOf(new Date().getDay()) >= 0) { location.replace('gym-session.html?d=' + ymd()); return; }

  function nextDay() { var d = new Date(); for (var i = 1; i < 8; i++) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i); if (DAYS.indexOf(x.getDay()) >= 0) return x; } return d; }
  function today() {
    var now = new Date(), h = '<h2 style="margin-top:4px">Today</h2>';
    if (DAYS.indexOf(now.getDay()) >= 0) h += '<p>' + NAMES[now.getDay()] + ' ' + dmy(ymd()) + ' is a training day.</p><a class="btn primary" id="open" href="gym-session.html?d=' + ymd() + '">Open today\'s session</a>';
    else { var n = nextDay(); h += '<p>' + NAMES[now.getDay()] + ' is a rest day.</p><a class="btn primary" id="open" href="gym-session.html?d=' + ymd(n) + '">Open ' + NAMES[n.getDay()] + ' ' + dmy(ymd(n)) + '</a>'; }
    h += '<p class="muted small" style="margin-top:14px">The programme: Monday runs and legs, Wednesday easy ride, Thursday hinge day, Friday bike intervals. Every number is filled in for you; press Done as filled, or change a number first.</p>';
    var days = ['Monday', 'Wednesday', 'Thursday', 'Friday'], base = new Date(); h += '<h3 style="margin:14px 0 6px">This week</h3><div class="days">';
    var mon = new Date(base.getFullYear(), base.getMonth(), base.getDate() - ((base.getDay() + 6) % 7));
    [0, 2, 3, 4].forEach(function (o, i) { var x = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + o); h += '<a class="btn" href="gym-session.html?d=' + ymd(x) + '"' + (ymd(x) === ymd() ? ' aria-current="date"' : '') + '>' + days[i] + ' ' + dmy(ymd(x)).slice(0, 5) + '</a>'; });
    h += '</div>';
    if (!window.matchMedia('(display-mode: standalone)').matches && !navigator.standalone) h += '<div class="note small">To keep this on your home screen: iPhone: Share > Add to Home Screen. Android: Chrome menu > Add to Home screen. It then opens with no signal.</div>';
    $('#main').innerHTML = streakHtml() + h;
  }
  // ---- rides as tiles and the weeks-in-a-row count (read-only on saved data; a missing number leaves its tile out)
  function num(v) { var x = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v; return typeof x === 'number' && isFinite(x) && x > 0 ? x : null; }
  function rideTiles(list) {
    var out = '';
    (list || []).forEach(function (c) {
      if (!c || (c.type && !/cycl|ride|bike/i.test(String(c.type)))) return;
      var km = num(c.km), min = num(c.min), sp = num(c.kmh != null ? c.kmh : c.speed), t = '';
      if (sp == null && km != null && min != null) sp = km / (min / 60);
      if (km != null) t += '<span class="tile"><b>' + esc(Math.round(km * 10) / 10) + '</b><small>km</small></span>';
      if (min != null) { var m = Math.round(min); t += '<span class="tile"><b>' + (m >= 60 ? Math.floor(m / 60) + ' h ' + pad(m % 60) : m) + '</b><small>' + (m >= 60 ? 'time' : 'min') + '</small></span>'; }
      if (sp != null) t += '<span class="tile"><b>' + esc((Math.round(sp * 10) / 10).toFixed(1)) + '</b><small>km/h</small></span>';
      if (t) out += '<div class="tiles" aria-label="Ride">' + t + '</div>';
    });
    return out;
  }
  function weekKey(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); if (isNaN(d)) return null; return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))); }
  function streakWeeks(now) {
    var have = {}, n = newStore();
    Object.keys(n.sessions).forEach(function (k) { var w = weekKey((n.sessions[k] && n.sessions[k].date) || k); if (w) have[w] = 1; });
    S.sessions.forEach(function (x) { var w = x && weekKey(x.date); if (w) have[w] = 1; });
    now = now || new Date(); var mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)), c = 0;
    if (!have[ymd(mon)]) mon = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() - 7);
    while (have[ymd(mon)]) { c++; mon = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() - 7); }
    return c;
  }
  function streakHtml() { var c = streakWeeks(); return c > 0 ? '<p class="streak" id="streak"><b>' + c + '</b> ' + (c === 1 ? 'week' : 'weeks') + ' in a row</p>' : ''; }
  function unsentOld() { return S.sessions.filter(function (x) { return !S.sent[x.id]; }); }
  function sendOld() {
    var list = unsentOld(); if (!list.length) { toast('Everything is already sent.'); return; }
    var body = JSON.stringify({ app: 'gym-log', v: 1, made: new Date().toISOString(), sessions: list }, null, 1), name = 'gym ' + ymd() + '.json', file;
    try { file = new File([body], name, { type: 'application/json' }); } catch (e) {}
    var mark = function () { list.forEach(function (x) { S.sent[x.id] = new Date().toISOString(); }); saveOldSent(); history_(); };
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: name }).then(function () { mark(); toast('Sent. Save it in OneDrive > Life > Health > Gym > Phone log.'); }, function (e) { if (e && e.name !== 'AbortError') toast('The file was not sent: ' + (e.message || e)); });
    else { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); if (confirm('The file was downloaded. Did you save it into OneDrive > Life > Health > Gym > Phone log?')) mark(); }
  }
  function history_() {
    var n = newStore(), cur = Object.keys(n.sessions).sort().reverse().map(function (d) { return n.sessions[d]; }), old = S.sessions.slice().reverse();
    var h = streakHtml() + '<h2>History</h2><p class="muted small">The Gym page on your PC has the progress charts. Workouts on this phone: ' + (cur.length + old.length) + '.</p><h3 style="margin-top:12px">New programme</h3><ul class="list" id="newList">';
    cur.forEach(function (x) { var un = !n.sent[x.date] && !(window.GymSync && window.GymSync.isSent(x.date, x)); h += '<li><a href="gym-session.html?d=' + esc(x.date) + '"><b>' + dmy(x.date) + '</b> ' + esc(x.day || '') + '</a>' + (un ? ' <span class="muted small">(not sent)</span>' : '') + '<br><span class="small muted">' + (x.exercises || []).length + ' exercises' + (x.cardio && x.cardio.length ? ', ' + x.cardio.length + ' ride' : '') + (x.painAfter != null ? ', back ' + x.painAfter + '/10 after' : '') + '</span>' + rideTiles(x.cardio) + '</li>'; });
    if (!cur.length) h += '<li class="muted">Nothing saved yet.</li>';
    h += '</ul><h3 style="margin-top:16px">Earlier workouts (old plan)</h3><p class="muted small">Kept as they were. ' + unsentOld().length + ' not sent yet.</p><button class="btn primary" id="send"' + (unsentOld().length ? '' : ' disabled') + '>Send old workouts to PC (' + unsentOld().length + ')</button><ul class="list" id="oldList">';
    old.slice(0, 80).forEach(function (x) {
      var top = (x.exercises || []).filter(function (e) { return e.lift; }).map(function (e) { var t = 0, r = 0; (e.sets || []).forEach(function (s) { if (!s.warm && +s.kg >= t) { t = +s.kg; r = s.reps; } }); return e.name + ' ' + t + ' kg x ' + r; }).join('; ');
      h += '<li><b>' + dmy(x.date) + '</b> ' + esc(x.day) + (S.sent[x.id] ? '' : ' <span class="muted small">(not sent)</span>') + '<br><span class="small muted">' + (x.exercises || []).length + ' exercises' + (x.cardio && x.cardio.length ? ', ' + x.cardio.length + ' cardio' : '') + (x.painAfter != null ? ', back ' + x.painAfter + '/10 after' : '') + (top ? '. ' + esc(top) : '') + '</span>' + rideTiles(x.cardio) + '</li>'; });
    if (!old.length) h += '<li class="muted">None.</li>';
    $('#main').innerHTML = h + '</ul>';
  }
  function render() { document.querySelectorAll('nav button').forEach(function (b) { b.setAttribute('aria-current', b.dataset.v === view ? 'page' : 'false'); }); if (view === 'today') today(); else history_(); }
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest('button'); if (!t) return;
    if (t.dataset.v) { view = t.dataset.v; render(); window.scrollTo(0, 0); return; }
    if (t.id === 'send') sendOld();
  });
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
    // a new version of the app takes over by itself: reload once so this page is the new one
    var had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', function () { if (had && !sessionStorage.getItem('gym-reloaded')) { sessionStorage.setItem('gym-reloaded', '1'); location.reload(); } });
  }
  render();
})();
