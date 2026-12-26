/* Gym log: sends finished sessions to the PC by themselves (19/12/2026).
   The PC makes one private Google Form (one long-text question). After the one-time link (#sync=...) has put its address, entry number and a sync code on this phone,
   every finished session is posted to that form in the background (a plain form post, no sign-in on the phone); the PC reads the answers and ignores any without the code.
   The address and code are never in this public site: they arrive in the link after "#", which the website never receives, and stay in this phone's storage.
   "Sent" here means the post left the phone without a network error (the form's answer cannot be read back); the PC's own read is the real proof.
   A post that fails is retried (page open, signal back, every minute while open) until it goes; unsent for 24 hours shows one plain line.
   His training days (24/12/2026): each change of a day, a time or a name is one line, with the moment he pressed: GYMPLAN1|<code>|{"at": ..., "days": {"3": ["18:00", "19:15", ""]}}. The computer puts it in
   his calendar. The moment decides whether today still follows, so every change keeps its own line, and a line that did not leave waits here and goes later, in the order he pressed.
   Food (24/12/2026): FOOD1|<code>|{"p": phone, "s": set, "q": number, "made": ..., "food": {...}}: a small copy with only what is new or changed (food/food-join.js), at most each minute, and when he leaves the app.
   A set starts with everything, in parts, and goes on with small copies; a new set starts once a week, after "Put back" and with a new link, so what was lost on the way is there again. This way goes one way only:
   nothing the computer has ever changes this phone. */
(function () {
  'use strict';
  var K = 'ttc-gym-sync-v1', SK = 'ttc-gym-session-v1', DAY = 24 * 3600 * 1000, busy = null, listeners = [];
  function rd(k) { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } }
  function st() { var c = rd(K) || {}; c.sent = c.sent || {}; c.q = c.q || {}; return c; }
  function wr(c) { try { localStorage.setItem(K, JSON.stringify(c)); return true; } catch (e) { return false; } }
  function pad(n) { return String(n).padStart(2, '0'); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function sig(rec) { var s = JSON.stringify(rec), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return s.length + ':' + h; }
  function has(r) { return !!(r && ((r.exercises || []).length || (r.cardio || []).length || r.runs)); }
  function on() { var c = st(); return !!(c.u && c.e && c.c); }
  function fromPack(p) {
    var j = JSON.parse(decodeURIComponent(escape(atob(String(p).replace(/-/g, '+').replace(/_/g, '/')))));
    if (!j || typeof j.u !== 'string' || !/^https:\/\/docs\.google\.com\/forms\/d\/e\/[A-Za-z0-9_-]+\/formResponse$/.test(j.u) || !/^entry\.\d+$/.test(j.e || '') || typeof j.c !== 'string' || j.c.length < 8) throw new Error('not a PC link');
    return j;
  }
  // takes the pack from a pasted link or from this page's address; returns { kind, text } or null
  function connect(text) {
    var m = /#sync=([A-Za-z0-9_-]+)/.exec(String(text || '')); if (!m) return { kind: 'bad', text: 'That is not the PC link. It has "#sync=" in it.' };
    try { var j = fromPack(m[1]), c = st(); if (c.food && c.u !== j.u) c.food.again = Date.now(); c.u = j.u; c.e = j.e; c.c = j.c; if (!wr(c)) return { kind: 'bad', text: 'This phone could not keep it (its storage is full or blocked).' }; return { kind: 'ok', text: 'Done. Your sessions, your days and what you eat now go to the computer by themselves.' }; }
    catch (e) { return { kind: 'bad', text: 'The PC link could not be read (' + (e.message || e) + '). Nothing was changed.' }; }
  }
  var arrived = null;
  (function () { if (/^#sync=/.test(location.hash || '')) { arrived = connect(location.hash); try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} } })();

  // the lines of his days that still have to go: c.days = [{ at, t }], c.dayt = the text of the newest one, sent or not
  // fresh: his days as they are when no line has them yet; otherwise null: the same as the newest line, or never changed and then the computer has the programme
  function fresh(c) {
    var D = window.GD, p = D && D.forPC && D.forPC(), q = Array.isArray(c.days) ? c.days : [], last = q.length ? q[q.length - 1].t : c.dayt; return !p || !p.t || last === p.t || (last == null && p.plain) ? null : p;
  }
  function noteDays(pressed, whole) {
    var c = st(), p = fresh(c); if (!p) return; var D = window.GD, t = p.t, q = Array.isArray(c.days) ? c.days : [];
    var now = Date.now(), m = pressed ? now : p.at, d = new Date(m); if (!m || m > now || d.toDateString() === new Date(now).toDateString()) m = now;   // found later, for example changed in the version before this one: the day of that press
    if (c.dayw && m <= c.dayw) m = c.dayw + 1; c.dayw = m;   // always later than the line before it: the computer passes over a line that is not
    var l = { at: new Date(m).toISOString(), t: t }; if (whole || (!pressed && p.back)) l.all = 1; c.days = q.concat([l]).slice(-30); c.dayt = t; try { D.put(K, JSON.stringify(c)); } catch (e) {}   // a full phone: tried again each minute
  }
  var gone = {};   // what left while the phone was too full to write it down: not sent twice
  function daysLeft() { var q = st().days; return Array.isArray(q) ? q.filter(function (x) { return !gone[x.at + x.t]; }) : []; }
  function sendDays() {
    noteDays(false); var l = daysLeft()[0], c = st(); if (!l) return Promise.resolve();
    var b = new URLSearchParams(); b.set(c.e, 'GYMPLAN1|' + c.c + '|' + JSON.stringify(l.all ? { at: l.at, all: 1, days: JSON.parse(l.t) } : { at: l.at, days: JSON.parse(l.t) }));
    return fetch(c.u, { method: 'POST', mode: 'no-cors', cache: 'no-store', body: b }).then(function () { gone[l.at + l.t] = 1; var c2 = st(); c2.days = daysLeft(); if (!c2.days.length) delete c2.days; wr(c2); return sendDays(); });
  }
  // The page loads days.js before this file, so the tie is made at once and no press can come before it. Should days.js ever come later, it is made when all files are in.
  // Under it a net: each minute, and when he leaves the app, his days are compared with the newest line (daysWait asks the same, so nothing says "Sent" before that).
  if (window.GD) hookDays(); else document.addEventListener('DOMContentLoaded', hookDays);
  function net() { noteDays(false); if (on() && (daysLeft().length || pending().length || foodDue())) flush(); }
  function daysWait() { return daysLeft().length > 0 || !!fresh(st()); }
  function leaving() { if (!fresh(st())) { if (on() && foodDue()) flush(); return; } noteDays(false); if (on()) flush(); }
  window.addEventListener('pagehide', leaving); window.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') leaving(); }, true);
  function hookDays() { if (window.GD && window.GD.hook) window.GD.hook.changed = function (whole) { noteDays(true, whole); if (on()) setTimeout(flush, 0); }; }

  // ---- food. c.food = { p: this phone, s: the set, q: the number of the next copy in it, m: the last unit that went, h: the mark of the record when all of it had gone, last: when that was, full: when the set began, n: copies since the set was whole }
  // How long one answer may be, Google does not say on its own pages; people on its help forum met the end near 32,700 signs for a whole answer. So 15,000 bytes, and nothing above 30,000.
  var FOOD = 'food-v1', LIMIT = 15000, MOST = 30000, WEEK = 7 * DAY, held = null, seen = { raw: null };
  function foodOn() { return !st().foodOff; }
  function foodState() { return held || st().food || null; }
  function keepFood(f) { var c = st(); c.food = f; if (f.h && !f.again) delete c.fq; held = wr(c) ? null : f; }   // a full phone: kept in mind, so that nothing goes twice each minute
  // the record as it stands, read from the phone's storage; the work is done only when it changed
  function foodNow() {
    var raw = null; try { raw = localStorage.getItem(FOOD); } catch (e) {} if (!raw || !window.FoodJoin) return null; if (seen.raw === raw) return seen.v && seen;
    seen = { raw: raw, v: null }; try { var v = JSON.parse(raw); if (v && v.v === 1 && Array.isArray(v.log)) { seen.h = window.FoodJoin.mark(v); seen.v = v; } } catch (e) {} return seen.v && seen;   // a damaged record is not sent; the Food page says it is damaged
  }
  function foodWait() { var r = foodOn() && foodNow(), f = foodState(); return !!r && !(f && f.h === r.h && !f.again); }
  function foodDue() { var f = foodState(); return foodWait() || !!(foodOn() && f && f.n > 0 && Date.now() - f.full > WEEK && foodNow()); }
  function foodAgain() { keepFood(Object.assign({}, foodState(), { again: Date.now() + Math.random() })); }   // also when nothing has gone yet: the first line may be on its way
  // the food record was damaged with its copy of the day before, and began again from nothing (food-data.js): for the computer this is another phone from then on, so what it has stays and the new presses come beside it
  function begun() { try { return localStorage.getItem(FOOD + '-begun-again') || ''; } catch (e) { return ''; } }
  function newSet(f) { var now = Date.now(); var u = begun(); return { u: u, p: f && f.p && (f.u || '') === u ? f.p : now.toString(36) + Math.floor(Math.random() * 1e9).toString(36), s: Math.max(now, f && f.s ? f.s + 1 : 0), q: 0, m: null, full: now, n: 0, last: f && f.last || 0 }; }
  function sendFood() {
    if (!foodDue()) return Promise.resolve(); var r = foodNow(), J = window.FoodJoin, f = foodState(), now = Date.now(), c = st(), whole = f && f.h, asked = f && f.again;
    if (!f || f.again || (f.u || '') !== begun() || (whole && f.n > 0 && now - f.full > WEEK)) f = newSet(f); var x = J.next(r.v, f.m, LIMIT, MOST); if (!x) { f = newSet(f); x = J.next(r.v, null, LIMIT, MOST); }   // the record changed and no press is newer than the last one that went: the clock went back, or a record came in. All of it
    if (!x) { keepFood(Object.assign({}, f, { h: r.h })); return Promise.resolve(); }
    var o = { v: 1, p: f.p, s: f.s, q: f.q, made: new Date(now).toISOString(), food: x.food }, rg = null; if (!x.left) o.end = 1; try { rg = window.FD && window.FD.ranges().r; } catch (e) {} if (rg) o.ranges = rg;
    var n = Object.assign({}, f, { q: f.q + 1, m: x.left || x.m[0] <= now ? x.m : [now, ''] }); if (x.big) n.big = 1; if (!x.left) { n.h = r.h; n.last = now; n.n = (f.n || 0) + (whole && f.q ? 1 : 0); }
    var b = new URLSearchParams(); b.set(c.e, 'FOOD1|' + c.c + '|' + JSON.stringify(o));
    return fetch(c.u, { method: 'POST', mode: 'no-cors', cache: 'no-store', keepalive: b.toString().length < 50000, body: b }).then(function () { var a = foodState(); if (a && a.s > n.s) return; if (a && a.again && a.again !== asked) n.again = a.again;   // a copy was put back while this one was on its way
      keepFood(n); return x.left ? sendFood() : null; });
  }

  function pending() {
    var store = rd(SK) || {}, ss = store.sessions || {}, c = st(), t = today();
    return Object.keys(ss).sort().filter(function (d) { var r = ss[d]; return has(r) && (r.end || d < t) && c.sent[d] !== sig(r); });
  }
  function isSent(date, rec) { return on() && !!rec && st().sent[date] === sig(rec); }
  function oldest() { var c = st(), o = daysLeft().length ? Date.parse(daysLeft()[0].at) || 0 : 0; pending().forEach(function (d) { var t = Date.parse(c.q[d] || ''); if (t && (!o || t < o)) o = t; }); if (c.fq && foodWait() && (!o || c.fq < o)) o = c.fq; return o; }
  function late() { var o = oldest(); return !!o && Date.now() - o > DAY; }
  function line() {
    if (!on()) return { kind: 'none', text: '' };
    var p = pending(); if (!p.length && !daysWait() && !foodWait()) return { kind: 'ok', text: foodOn() && foodNow() ? 'Everything is on its way to the computer: gym and food. If a session is missing there, press Send by hand.' : 'Sent, not confirmed by the PC. If a session is missing there, press Send by hand.' };
    if (late()) return { kind: 'bad', text: 'Not sent to the PC yet: no connection.' };
    return { kind: 'wait', text: 'Waiting to send to the PC. It tries again by itself.' };
  }
  function changed() { listeners.forEach(function (f) { try { f(); } catch (e) {} }); }
  function body(rec) { var b = new URLSearchParams(), c = st(); b.set(c.e, 'GYM1|' + c.c + '|' + JSON.stringify(rec)); return b; }
  function flush() {
    if (!on()) return Promise.resolve(0); if (busy) return busy;
    var c0 = st(), p = pending(), now = new Date().toISOString(); p.forEach(function (d) { if (!c0.q[d]) c0.q[d] = now; }); if (foodWait()) c0.fq = c0.fq || Date.now(); else delete c0.fq; wr(c0);   // since when something has been waiting
    var n = 0, chain = sendDays().catch(function () {});   // his days first; when they do not go, the sessions still try
    p.forEach(function (d) {
      chain = chain.then(function () {
        var rec = (rd(SK) || {}).sessions && (rd(SK) || {}).sessions[d]; if (!rec) return;
        return fetch(c0.u, { method: 'POST', mode: 'no-cors', cache: 'no-store', body: body(rec) }).then(function () { var c = st(); c.sent[d] = sig(rec); delete c.q[d]; wr(c); n++; });
      });
    });
    busy = chain.catch(function () {}).then(sendFood).then(function () { return n; }, function () { return n; }).then(function (x) { busy = null; changed(); return x; });
    return busy;
  }
  window.addEventListener('online', function () { flush(); });
  setInterval(net, 60000);
  window.GymSync = { v: 26, on: on, connect: connect, flush: flush, pending: pending, isSent: isSent, line: line, late: late, daysWait: daysWait, food: function () { var f = foodState(); return { on: foodOn(), any: !!foodNow(), wait: foodWait(), last: f && f.last || 0, big: f && f.big || 0 }; }, foodAgain: foodAgain, foodSwitch: function (yes) { var c = st(); if (yes) delete c.foodOff; else c.foodOff = 1; return wr(c); }, arrived: function () { return arrived; }, onChange: function (f) { listeners.push(f); } };
  setTimeout(flush, 300);
})();
