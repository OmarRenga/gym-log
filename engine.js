/* The session behind the pages (24/12/2026). No screen code here.
   SAVED DATA. 'ttc-gym-session-v1' holds his sessions, in the shape the app has used since 17/12/2026; sync.js and the PC read the same shape. Three rules:
   1. Opening or looking never writes. A session is written only when its record differs from what it was when it was opened.
   2. Every write reads the phone's storage again first and changes only this one day (or one setting), so nothing else can be lost.
   3. Missing means empty. Unreadable means stop and say so: nothing is written over it.
   'gym-day-v1' holds what is typed but not ticked yet, so a closed phone loses nothing. It never wins over a saved session. */
(function () {
  'use strict';
  var T = window.Training, P = window.GYM_PLAN, F = window.Fill, D = window.GD;
  var NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function pad(n) { return ('0' + n).slice(-2); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dmy(s) { return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); }
  function n0(v) { v = parseFloat(v); return isFinite(v) ? v : 0; }
  function fnum(v) { return v === '' || v == null || v !== v ? '' : String(Math.round(v * 100) / 100); }
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  var KEY = 'ttc-gym-session-v1', OLDKEY = 'gym.v1', WORK = 'gym-day-v1', COPY = 'gym-copy-before-v24', V = 24.1, R = window.GR || { put: function (x) { return x; }, slot: function () { return 0; } };
  var problem = '', REAL = { sessions: {}, sent: {} }, OLD = { sessions: [], sent: {} };
  // reads one saved store: { ok, v } ; missing is an empty store, unreadable is not ok
  function readKey(k, list) {
    var t; try { t = localStorage.getItem(k); } catch (e) { return { ok: false, why: 'blocked' }; }
    if (t === null || t === '') return { ok: true, v: { sessions: list ? [] : {}, sent: {} }, raw: null };
    var v; try { v = JSON.parse(t); } catch (e) { return { ok: false, why: 'unreadable' }; }
    if (!v || typeof v !== 'object' || Array.isArray(v)) return { ok: false, why: 'unreadable' };
    if (v.sessions == null) v.sessions = list ? [] : {}; if (v.sent == null) v.sent = {};
    if (typeof v.sessions !== 'object' || Array.isArray(v.sessions) !== !!list || typeof v.sent !== 'object') return { ok: false, why: 'unreadable' };
    if (!list && Object.keys(v.sessions).some(function (d) { var x = v.sessions[d]; return !x || typeof x !== 'object' || (x.exercises != null && !Array.isArray(x.exercises)) || (x.cardio != null && !Array.isArray(x.cardio)) || (x.runs != null && typeof x.runs !== 'object') || (x.exercises || []).concat(x.cardio || []).some(function (e) { return !e || typeof e !== 'object' || [e.sets, e.warmups].some(function (l) { return l != null && (!Array.isArray(l) || l.some(function (z) { return !z || typeof z !== 'object'; })); }); }); })) return { ok: false, why: 'unreadable' };
    return { ok: true, v: v, raw: t };
  }
  function load() { var a = readKey(KEY, false), b = readKey(OLDKEY, true); if (a.ok) REAL = a.v; else problem = a.why; if (b.ok) OLD = b.v; else OLD.bad = true; return a.ok; }
  load();
  // the one way to write his store: read again, change one thing, write. Returns '' or a plain reason.
  var FULL = 'This phone could not keep it: its storage is full or blocked.', BAD = 'The saved sessions on this phone cannot be read, so nothing was written over them.';
  function change(fn) {
    if (!D.win.mine()) return D.win.OTHER;
    var a = readKey(KEY, false); if (!a.ok) { problem = a.why; return a.why === 'blocked' ? FULL : BAD; }
    if (a.raw !== null) { try { if (localStorage.getItem(COPY) === null) localStorage.setItem(COPY, a.raw); } catch (e) {} }   // one copy of everything as it was before this version first wrote
    var no = fn(a.v); if (no) { REAL = a.v; return no; } try { D.put(KEY, JSON.stringify(a.v)); } catch (e) { return FULL; }
    REAL = a.v; return '';
  }
  function today() { return ymd(new Date()); }

  var SHORT = { squat: 'Back squat', bench: 'Bench press', benchblock: 'Bench press', pullup: 'Pull-up', hipthrust: 'Hip thrust', deadbug: 'Dead bug', sideplank: 'Side plank', bridge: 'Glute bridge', rdl: 'Romanian deadlift', incline: 'Incline dumbbell press', pulldown: 'Lat pulldown', pulldownblock: 'Lat pulldown', split: 'Rear-foot split squat', goblet: 'Goblet split squat', carry: 'Kettlebell carry' };
  var MUSTKG = /^(bar|db|cable|ball|follow)$/;   // the real app's rule: these need a weight before a tick
  var KEPT = { full: 'Whole session', swap: 'Easier on my back', minimum: '20 minutes', walk: 'Easy 20, no weights' };

  // what is on the screen and what is typed but not ticked. Only a help: when it cannot be read it starts empty.
  var st = { v: 24, screen: 'home', date: '', days: {}, rest: null }, trouble = '';
  try { var w0 = JSON.parse(localStorage.getItem(WORK)); if (w0 && w0.v >= 19 && w0.v <= 24 && w0.days && typeof w0.days === 'object') { st = Object.assign(st, w0, { v: 24 }); if (w0.v === 19 || w0.v >= 22 && w0.v < 24) Object.keys(st.days).forEach(function (d) { var x = st.days[d]; x.src = x.inPlan ? x.dow : null; }); } } catch (e) {}
  function recText(date) { return JSON.stringify(REAL.sessions[date] || null); }
  function anyDone(ss) { return ss.steps.some(function (x) { return x.sets.some(function (z) { return z.done; }); }); }
  function typedAny(ss) { return ss.steps.some(function (x) { return x.orig || x.sets.some(function (z) { return z.typed || z.mine || z.added; }); }); }   // changed by him, though nothing is ticked yet
  // how much a session holds. A shorter save never replaces a fuller one without keeping it: the fullest copy of each day stands in "older", the last 30 days of them, as version 21 did
  function sizeOf(r) { var R = r.runs; return (r.exercises || []).reduce(function (a, e) { return a + (e.sets || []).length + (e.warmups || []).length; }, (r.cardio || []).length + (R ? R.done ? +R.runs || 1 : (R.ran || []).filter(Boolean).length : 0)); }
  function keepFuller(s, date, r) { var was = s.sessions[date], old = Array.isArray(s.older) ? s.older : [], mine = old.filter(function (o) { return o && o.date === date; })[0]; if (was && sizeOf(was) > sizeOf(r) && !(mine && sizeOf(mine) >= sizeOf(was))) s.older = old.filter(function (o) { return !o || o.date !== date; }).concat([was]).slice(-30); }
  var late = false;   // the last keep was refused because another window saved this day: the screen must be drawn again
  // a full phone: what is kept open here is only a help, so it gives way to the session itself: the oldest other day first, then this day's. False when there is nothing left to give
  function room() { var ds = Object.keys(st.days).sort().filter(function (d) { return d !== st.date; }); try { if (ds.length) { delete st.days[ds[0]]; localStorage.setItem(WORK, JSON.stringify(st)); return true; } if (localStorage.getItem(WORK) === null) return false; localStorage.removeItem(WORK); return true; } catch (e) { return ds.length > 0; } }
  // this day does not fit as it stands here. Is anything of his lost by that? Not when his ticks are in the saved session and nothing typed is still open: then only the versions he chose are kept here, and no line is shown
  function safe(ss) {
    var bare = function (t) { var o = JSON.parse(t); delete o.kept; delete o.version; return JSON.stringify(o); }; if (ss && (bare(JSON.stringify(record(ss))) !== bare(ss.base) || ss.steps.some(function (x) { return (x.orig && !doneN(x)) || x.sets.some(function (z) { return !z.done && (z.typed || z.mine || z.added); }); }))) return false;
    try { D.put(WORK, JSON.stringify(Object.assign({}, st, { days: {} }))); return true; } catch (e) { return false; }
  }
  // what the computer has of a day, as a short mark of its text: it stays when the day is changed, so a day put back as it was is known as sent
  function sum(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return t.length + ':' + h; }
  function had(s, d, t) { if (!s.sentAs || typeof s.sentAs !== 'object') s.sentAs = {}; s.sentAs[d] = sum(t); }
  // called after every press: keeps what is typed, and writes the session when it changed. Returns '' or why it could not be kept.
  function keep() {
    late = false; if (!D.win.mine()) return trouble = D.win.OTHER; var bad = '', ss = st.days[st.date];
    if (ss) {
      var r = record(ss), t = JSON.stringify(r);
      if (t !== ss.base) {
        if (anyDone(ss) || REAL.sessions[ss.date]) {
          var clash = false, none = !anyDone(ss) && ss.fresh;   // he took back the only ticks of a session begun just now: it was never a session
          do bad = change(function (s) { if (JSON.stringify(s.sessions[ss.date] || null) !== ss.sig) { clash = true; return 'This day was changed in another window too. What is saved there is shown now.'; } if (s.sent[ss.date]) had(s, ss.date, ss.sig); if (none) { if (sizeOf(s.sessions[ss.date] || {}) > 1) keepFuller(s, ss.date, r); delete s.sessions[ss.date]; } else { keepFuller(s, ss.date, r); s.sessions[ss.date] = r; } delete s.sent[ss.date]; }); while (bad === FULL && room());
          if (!bad) { ss.base = t; ss.sig = recText(ss.date); } else if (clash) { late = true; delete st.days[ss.date]; }
        }
        ss.used = today();
      } else if (!ss.used && typedAny(ss)) ss.used = today();
    }
    var ds = Object.keys(st.days).sort(); ds.forEach(function (d) { var q = st.days[d]; if (d !== st.date && !q.used) delete st.days[d]; }); while ((ds = Object.keys(st.days).sort()).length > 4) delete st.days[ds[0] === st.date ? ds[1] : ds[0]];
    // this day is what he is pressing on. When it does not fit, the oldest other day kept open here gives way; its ticks are in the saved session
    for (;;) { try { D.put(WORK, JSON.stringify(st)); break; } catch (e) { ds = Object.keys(st.days).sort().filter(function (d) { return d !== st.date; }); if (!ds.length) { if (bad || !safe(ss)) bad = bad || FULL; break; } delete st.days[ds[0]]; } }
    trouble = bad; return bad;
  }
  // equipment: his number; the standing numbers of 18/12/2026 until he sets one; blank when he cleared it in the earlier version
  function equip(k) { var d = { handle: 5, dbMax: 50, cableStep: 2.5, dbStep: 5 }, v = REAL[k]; return v != null && v !== '' ? v : k === 'dbStep' || !REAL.equipSet1812 ? d[k] : ''; }
  function setEquip(k, v) { return change(function (s) { if (!s.equipSet1812) { [['handle', 5], ['dbMax', 50], ['cableStep', 2.5]].forEach(function (d) { if (s[d[0]] == null || s[d[0]] === '') s[d[0]] = d[1]; }); s.equipSet1812 = 1; } s[k] = v; }); }   // blank is allowed: he does not know it
  function pullName() { return REAL.pull === 'Bar row' ? 'Bar row' : 'Pull-up'; }

  function sessionsBefore(date) { return Object.keys(REAL.sessions).filter(function (d) { return d < date; }).sort(); }
  function exIn(rec, key) { return (rec.exercises || []).filter(function (x) { return (x.key || F.keyOf(x.name)) === key && !x.testOnly; })[0]; }
  // his own bench press and the programme's are one lift: each shows the other's last weight, but only the programme's own feeds its rules (gym-fill.js reads the key)
  var SAME = {}; Object.keys(D.TWIN).forEach(function (k) { if (D.isLift(k)) (SAME['x-' + D.TWIN[k]] = SAME['x-' + D.TWIN[k]] || []).push(k); });
  function lastSets(key, date) {
    var a = lastOf(key, date), l = (SAME[key] || []).map(function (k) { return lastOf(k, date); }).concat([a]).filter(function (q) { return q.date; }).sort(function (x, y) { return x.date < y.date ? 1 : -1; }); return l.length ? l[0].sets : [];
  }
  function lastDate(key, date) { return [key].concat(SAME[key] || []).map(function (k) { return lastOf(k, date).date || ''; }).sort().pop(); }
  // is the weight he set newer than the session that used the exercise last? Set during that session counts as newer; the versions before 24/12/2026 kept only the day.
  function setSince(on, d) { if (!on || !d) return !!on; if (on.length === 10) return on > d; var r = REAL.sessions[d] || {}, at = Math.min(Date.parse(r.start || r.end || d + 'T12:00:00'), Date.parse(d + 'T23:59:59')); return Date.parse(on) > at; }   // a session typed in days later counts on its own day
  function lastOf(key, date) {
    var ds = sessionsBefore(date).reverse();
    for (var i = 0; i < ds.length; i++) { var e = exIn(REAL.sessions[ds[i]], key); if (e && (e.sets || []).some(function (z) { return z.kg || z.reps || z.sec; })) return { date: ds[i], sets: (e.sets || []).filter(function (z) { return !z.test && !z.warmup; }) }; }
    return {};
  }
  function hist(key) {
    return Object.keys(REAL.sessions).sort().map(function (d) { var e = exIn(REAL.sessions[d], key) || (SAME[key] || []).map(function (k) { return exIn(REAL.sessions[d], k); }).filter(Boolean)[0]; if (!e) return null; var ss = (e.sets || []).filter(function (z) { return !z.test && !z.warmup && (z.kg || z.reps || z.sec); }); return ss.length ? { date: d, sets: ss } : null; }).filter(Boolean);
  }
  // The programme's numbers for one of its days (src), done on this date. A day he moved is worked out as if it stood on its own weekday of the same week: what was done before today counts as before it.
  function own(date, src) { return T.addDays(T.mondayOf(date), (src + 6) % 7); }
  function fillFor(date, src) { var at = own(date, src || 1); return F.build(T, P, sessionsBefore(date).map(function (d) { var h = clone(REAL.sessions[d]); if (h.src === 0) h.kept = 'full'; else if (h.src) h.date = own(d, h.src); if (h.date >= at) h.date = T.addDays(at, -1); return h; }), at, { week: T.weekOf(null, date), pull: pullName(), dbStep: equip('dbStep'), handle: equip('handle'), dbMax: equip('dbMax'), cableStep: equip('cableStep') }); }

  var RUN = 'Back 0 to 2, legs not sore, ground dry and flat: run. If not, 10 minutes of easy bike.';
  // RULE, weights: the last time he did a lift in any form decides: the programme's own, the light day, the 20 minutes, his own version. No number filled in is more than one step of that lift above the heaviest set of that time.
  // If the programme asks more, it starts at what he did, says so, and one press takes the programme's number. Each number is judged by itself. A weight he typed himself is his.
  // A test set follows his last test as long as he last did at least 80% of it. After 14 days or more without a session every lift starts lower (13.5).
  var SWAPS = { 'sw-squat': 'goblet-bench', 'sw-rdl': 'pull-through' }, FORMS = {};
  function liftOf(key) { return SWAPS[key] || (D.isLift(key) && D.TWIN[key]) || (/^x-/.test(key) ? key.slice(2) : key); }
  Object.keys(D.TWIN).concat(Object.keys(SWAPS)).forEach(function (k) { if (D.isLift(k)) (FORMS[liftOf(k)] = FORMS[liftOf(k)] || []).push(k); });
  function lastTime(key, date, plain) {   // { date, sets, top, imp, own }: the last session with a weight in it; its warm-ups do not count, its test sets do (plain: they do not)
    var id = liftOf(key), ks = ['x-' + id].concat(FORMS[id] || []), ds = sessionsBefore(date), i, sets, imp, own; if (!FORMS[id] && !/^x-/.test(key)) ks = [key];
    for (i = ds.length - 1; i >= 0; i--) { sets = []; imp = ''; own = false; ks.forEach(function (k) { (REAL.sessions[ds[i]].exercises || []).forEach(function (e) { if ((e.key || F.keyOf(e.name)) !== k || e.testOnly) return; imp = imp || e.implement || ''; own = own || /^x-/.test(k); sets = sets.concat((e.sets || []).filter(function (z) { return !z.warmup && !(plain && z.test); })); }); }); var top = Math.max.apply(null, [0].concat(sets.map(function (z) { return n0(z.kg); }))); if (top > 0 || (sets.length && key === 'pullup')) return { date: ds[i], sets: sets, top: top, imp: imp, own: own }; } return null;
  }
  function lastTest(key, date) { var ds = sessionsBefore(date), i, m; for (i = ds.length - 1; i >= 0; i--) { m = 0; (REAL.sessions[ds[i]].exercises || []).forEach(function (e) { if ((e.key || F.keyOf(e.name)) === key) (e.sets || []).forEach(function (z) { if (z.test) m = Math.max(m, n0(z.kg)); }); }); if (m) return m; } return 0; }
  // a break: 14 days or more without any session since that day, up to this one (days still to come are not a break). Gives the days, or 0
  function pause(on, date) { var end = date < today() ? date : today(), prev = on, most = 0, gap = function (d) { most = Math.max(most, Math.round((Date.parse(d) - Date.parse(prev)) / 864e5)); prev = d; }; sessionsBefore(date).forEach(function (d) { if (d > on && has(REAL.sessions[d])) gap(d); }); if (end > prev) gap(end); return most >= 14 ? most : 0; }
  function floor5(v) { return Math.floor(v / 5 + 1e-9) * 5; }
  // the first time back after a break (13.5): the bar at 90%, rounded down to 5 kg and not below 20; a dumbbell or a cable one step less; ball, bells and body weight as they were
  function eased(x, o) {
    var id = liftOf(x.key), e = D.ex(id) || {}, kit = (e.kit || []).join(' '), w = o.top, st1 = stepUp(x), least = (equip('handle') || 5) + 5, how = /^(split-squat|goblet-split)$/.test(id) && !o.own ? (o.imp === 'db' ? 'db' : '') : /\b(bar|ezbar|trapbar)\b/.test(kit) ? 'bar' : /dumbbell/.test(kit) ? 'db' : /cable|latbar/.test(kit) ? 'cable' : '';
    return how === 'bar' ? { kg: Math.min(w, Math.max(20, floor5(w * 0.9))), say: 'at 90% of your last ' } : how ? { kg: Math.max(w - st1, Math.min(w, how === 'db' ? least : st1)), say: 'one step under your last ' } : { kg: w, say: 'at your last ' };
  }
  // one step, as the programme's own rules take it: the bar 5; a dumbbell or a cable his own step; the bell held at a pull-up or added to a carry 6
  function stepUp(x) { var id = liftOf(x.key), kit = ((D.ex(id) || {}).kit || []).join(' '); return /^(pull-up|suitcase-carry)$/.test(id) ? 6 : /^(split-squat|goblet-split)$/.test(id) || /dumbbell/.test(kit) ? Math.max(5, equip('dbStep') || 5) : /cable/.test(kit) ? equip('cableStep') || 2.5 : 5; }
  function held(x, date) {
    if (x.kind !== 'lift' || x.testOnly) return x; var l = x.hasKg ? lastTime(x.key, date) : null, on = l ? l.date : lastDate(x.key, date), off = on ? pause(on, date) : 0, lo = x.range ? x.range[0] : x.lo, his = function (z) { return z.done || z.typed || z.mine || z.own; };
    if (off && lo) { x.sets.forEach(function (z) { if (his(z) || z.test || !(z.v > lo)) return; z.v = lo; if (z.f) z.f.v = lo; }); x.notes = ['After ' + off + ' days without a session the reps start at the bottom of the range.'].concat(x.notes || []); }
    if (!l) return x; var o = off ? lastTime(x.key, date, true) || l : null, back = o && eased(x, o), most = l.top + stepUp(x), start = l.top, asks = 0, test = null, tt = x.testKey && !off ? lastTest(x.key, date) : 0; if (back) { start = Math.min(back.kg, most); most = start; if (x.imp === 'db' && o.imp === 'ball') { x.imp = 'ball'; x.db = false; } }
    x.sets.forEach(function (z) {
      if (his(z) || !(n0(z.kg) > most + 1e-9) || (z.test && tt && l.top >= Math.max(20, floor5(tt * 0.8)))) { if (z.test) test = z; return; }   // a test set: the programme's number stands when he last did at least 80% of his last test
      asks = Math.max(asks, z.kg); z.asks = z.kg; z.kg = start || ''; if (z.test) test = z; else if (test && test.asks && x.backoff) z.kg = Math.min(z.kg, Math.max(Math.min(20, start), floor5(start * 0.8))); if (z.f) z.f.kg = z.kg; });
    if (asks) x.must = back ? off + ' days without a session: it starts ' + (o.top ? back.say + fnum(o.top) + ' kg.' : 'without weight, as you last did it.') + ' The programme says ' + fnum(asks) + ' kg.' : l.top ? 'The programme says ' + fnum(asks) + ' kg. You last did ' + fnum(l.top) + ' kg, so it starts there.' : 'The programme says ' + fnum(asks) + ' kg. You last did it without weight.'; return x;
  }
  function takeAsked(x) { x.sets.forEach(function (z) { if (z.asks && !z.done) { z.kg = z.asks; z.mine = true; } delete z.asks; }); x.must = ''; }   // his press: the programme's number after all

  // ---- the steps of a day: each run block, lift or ride is one step with sets that are ticked
  function liftStep(it, date) {
    var unit = it.unit === 'seconds' ? 'sec' : 'reps', hasKg = !(it.type === 'bw' || it.type === 'bridge') && !it.testOnly, last = it.testOnly ? [] : lastSets(it.key, date), side = it.perSide ? (/split|goblet/.test(it.key) ? ' a leg' : ' a side') : '';
    var g = it.testOnly ? 'As many clean reps as you can' : it.sets[0].test ? 'One hard set of 5, then ' + (it.sets.length - 1) + ' at 80%' : it.range[0] + ' to ' + it.range[1] + (unit === 'sec' ? ' seconds' : ' reps') + side + (it.left != null ? ', stop when you could do ' + it.left + ' more' : '');
    var notes = [it.how, it.implement === 'ball' ? 'The slam ball.' : it.implement === 'db' && /split|goblet/.test(it.key) ? 'One adjustable dumbbell, upright at the chest.' : '', it.why].concat(it.notes || []).filter(Boolean);
    return { id: it.key + (it.testOnly ? ':t' : ''), key: it.key, kind: 'lift', name: it.testOnly ? pullName() + ' test' : it.key === 'pullup' ? pullName() : (SHORT[it.key] || it.name), full: it.name, unit: unit, hasKg: hasKg, needKg: hasKg && MUSTKG.test(it.type), each: it.implement === 'db' && it.key === 'incline', side: side, guide: g, notes: notes, left: it.left, leftNow: it.left, range: it.range, rest: typeof it.rest === 'number' && it.rest > 0 ? it.rest : 90,
      step: it.implement === 'db' ? equip('dbStep') : (it.type === 'cable' || it.key === 'pulldownblock') && equip('cableStep') > 0 ? equip('cableStep') : 2.5, notch: equip('cableStep') > 0 ? it.notch || (it.type === 'cable' ? { dir: 1, step: equip('cableStep') } : null) : null, cable: it.type === 'cable', db: it.implement === 'db', backoff: !!it.backoff, testKey: it.testKey || '', testOnly: !!it.testOnly, imp: it.implement || '',
      sets: setsOf(it.sets), plain: it.testKey && !it.testOnly ? setsOf(it.plain) : null };
    function setsOf(l0) { return l0.map(function (z, j) { var l = last[Math.min(j, last.length - 1)] || null; return { kg: z.kg, v: unit === 'sec' ? z.sec : z.reps, f: { kg: z.kg, v: unit === 'sec' ? z.sec : z.reps }, test: !!z.test, warm: false, done: false, last: l ? { kg: l.kg, v: unit === 'sec' ? l.sec : l.reps } : null }; }); }
  }
  function rideStep(cd) {
    var e = cd.efforts, g = cd.test ? '20 minutes, hard and steady' : e ? e.n + ' hard x ' + e.len + ' min, ' + e.easy + ' easy between' : 'Easy, heart rate ' + cd.hr[0] + ' to ' + cd.hr[1];
    return { id: 'ride:' + cd.kind, key: cd.kind, kind: 'ride', name: cd.kind === 'finisher' ? 'Easy bike finish' : cd.name, full: cd.name, guide: g, notes: [cd.note, e ? 'Hard efforts: heart rate ' + cd.hard[0] + ' to ' + cd.hard[1] + ', never above ' + cd.hrMax + '. Easy between: 125 to 145.' : 'Heart rate ' + cd.hr[0] + ' to ' + cd.hr[1] + (cd.hrMax ? ', never above ' + cd.hrMax : '') + '.', 'Kilometres have no target. Leave them blank if you like.'].filter(Boolean), test: !!cd.test, efforts: e ? clone(e) : null, eff0: e ? clone(e) : null, hr: cd.hr, rest: 0,
      hr0: cd.hr, sets: [{ min: cd.min, km: '', hr: '', f: { min: cd.min }, lastKm: cd.lastKm, done: false }] };
  }
  function runStep(r, fw) {
    var sets = []; for (var i = 0; i < r.runs; i++) sets.push({ sec: '', shoe: 'shoes', done: false });
    return { id: 'runs', key: 'runs', kind: 'run', name: 'Runs', full: 'Runs, before the squat', dist: r.dist, guide: r.dist + ' at ' + r.effort + ', rest: ' + r.rest.toLowerCase(), effort: r.effort, restWord: r.rest, stepName: r.step, fw: fw, must: RUN, rest: /min/.test(r.rest) ? n0(r.rest) * 60 : 0, step: 0.5,
      notes: ['Warm up first: easy jog for 3 minutes, then the drills.', r.buildup ? 'Two build-up runs of 60 m first, at about 60% and 80%, in running shoes. They are not counted.' : '', 'Run only if your back is 0 to 2, your legs are not sore and the ground is dry and flat. Otherwise 10 minutes of easy bike.', r.easy ? 'Easy runs only this week, never sprints.' : '', '60% is relaxed with long strides. 75 to 80% is quick but relaxed. 90 to 95% is nearly flat out but smooth.', fw.locked ? fw.why + '.' : 'Barefoot or barefoot shoes on at most ' + fw.cap + ' of the ' + r.runs + '. Fully barefoot only on short even grass or a clean smooth track.', r.why].filter(Boolean), sets: sets };
  }
  // one of his own exercises. The numbers are his: the app fills in what he set and the weight he used last, and never raises them.
  function ownStep(it, date) {
    var e = D.exOf(it); if (!e) return null; var key = 'x-' + it.x, soft = D.gentler(e), notes = [e.how, soft ? 'Loads the lower back. Gentler: ' + soft.name + '.' : ''].filter(Boolean), base = { id: key, key: key, name: e.name, full: e.name, own: true, notes: notes, load: !!e.back, soft: soft ? soft.id : '', softName: soft ? soft.name : '', rest: it.rest, left: null, leftNow: null };
    if (it.x === 'run-easy' || e.run) base.must = RUN;
    if (e.count === 'km') return Object.assign(base, { kind: 'ride', guide: it.lo === it.hi ? it.lo + ' minutes' : it.lo + ' to ' + it.hi + ' minutes', test: false, efforts: null, eff0: null, hr: [null, null], hr0: [null, null], ctype: /ride|bike/.test(it.x) ? 'Cycling' : /run/.test(it.x) ? 'Running' : /walk|hike/.test(it.x) ? 'Walking' : e.name, notes: notes.concat('Kilometres have no target. Leave them blank if you like.'), sets: [{ min: it.lo, km: '', hr: '', f: { min: it.lo }, lastKm: null, done: false }] });
    var sec = /sec/.test(e.count), kg = /^kg/.test(e.count), lt = kg ? lastTime(key, date) : null, reps = lastSets(key, date), last = lt ? (lt.sets.some(function (z) { return !z.test && n0(z.kg) > 0; }) ? lt.sets.filter(function (z) { return !z.test && n0(z.kg) > 0; }) : lt.sets.filter(function (z) { return n0(z.kg) > 0; })) : reps, mine = it.kg !== '' && it.kg != null && (!last.length || setSince(it.kgOn, lt ? lt.date : lastDate(key, date))), db = (e.kit || []).some(function (k) { return /^dumbbell/.test(k); }), cable = (e.kit || []).indexOf('cable') >= 0, side = e.side ? ' a ' + e.side : '', sets = [];
    for (var j = 0; j < it.sets; j++) { var l = last[Math.min(j, last.length - 1)] || null, w = kg ? (mine || !l ? it.kg : l.kg) : '', v = l ? n0(sec ? l.sec : l.reps) : 0; v = v ? Math.max(it.lo, Math.min(it.hi, v)) : it.lo; if (w == null) w = ''; sets.push({ kg: w, v: v, f: { kg: w, v: v }, own: mine || undefined, test: false, warm: false, done: false, last: l ? { kg: l.kg, v: sec ? l.sec : l.reps } : null }); }
    return Object.assign(base, { kind: 'lift', lo: it.lo, unit: sec ? 'sec' : 'reps', hasKg: kg, needKg: kg, each: !!e.each, side: side, guide: (it.lo === it.hi ? it.lo : it.lo + ' to ' + it.hi) + (sec ? ' seconds' : ' reps') + side, step: db ? equip('dbStep') || 5 : cable && equip('cableStep') > 0 ? equip('cableStep') : 2.5, notch: null, cable: cable, db: false, imp: '', testKey: '', sets: sets });
  }
  // the gentler exercise in place of one that loads the lower back: the programme's own swap for its lifts, the list's for his
  function gentle(x, src, date) {
    if (!x.own) return swapStep(clone(x), src); if (!x.soft) return x; var e = D.ex(x.soft), n = x.sets.filter(function (z) { return !z.warm; }).length, s = ownStep({ x: e.id, sets: e.count === 'km' ? 1 : n, lo: e.lo, hi: e.hi, rest: e.rest, kg: '' }, date);
    s.id = 'sw-' + x.id; s.load = false; s.notes.unshift('In place of: ' + x.full + '.'); return s;
  }
  function softName(x, src) { if (!x.load) return ''; return x.own ? x.softName : x.key === 'runs' ? 'Easy bike' : (gentle(x, src, today()) || {}).name; }
  // the same, for one exercise and for today only; press again and the first one is back
  function soften(ss, i) { var x = ss.steps[i]; if (doneN(x)) return 'You have ticked sets of this one. Take those back first.'; if (x.orig) { x.orig.item = x.item; ss.steps[i] = x.orig; return; } var s = gentle(x, ss.src, ss.date); s.orig = x; s.of = keyOfStep(x); s.instead = x.id; s.item = x.item; ss.steps[i] = held(R.put(s, ss.type), ss.date); }
  // what each version of the day changes, word for word from the programme's own swap list and short version
  function plainLift(id, name, guide, sets, kg, v, unit, note) { return { id: id, key: id, kind: 'lift', name: name, full: name, unit: unit || 'reps', hasKg: kg !== null, needKg: false, side: '', guide: guide, notes: [note], left: null, leftNow: null, rest: 90, step: 2.5, notch: null, sets: Array.apply(null, Array(sets)).map(function () { return { kg: kg === null ? '' : kg, v: v, test: false, warm: false, done: false, last: null }; }) }; }
  function easyBike(id, min, name, guide, note) { return { id: id, key: 'easy', kind: 'ride', name: name, full: name, guide: guide, notes: [note], test: false, efforts: null, hr: [125, 145], rest: 0, sets: [{ min: min, km: '', hr: '', lastKm: null, done: false }] }; }
  function runInfo(x) { return { runs: x.sets.length, dist: x.dist, effort: x.effort, rest: x.restWord, step: x.stepName }; }
  // the easy bike in place of the runs, with his reason; the runs are kept inside it, so he can go back
  function bikeForRuns(ss, i, why) { var x = ss.steps[i]; if (why !== '' && !x.orig && x.sets.some(function (z) { return z.done; })) return; if (why === '') { if (x.orig && x.sets[0].done) return 'The easy bike is ticked. Take that back first.'; if (x.orig) ss.steps[i] = x.orig; return; } if (x.orig) { x.why = why; return; } var b = easyBike('runs-bike', 10, 'Easy bike', 'In place of the runs, heart rate 125 to 145', 'Never move the runs to another day.'); b.orig = x; b.runs = runInfo(x); b.why = why; ss.steps[i] = b; }
  function swapStep(x, dow) {
    var was = 'In place of: ' + x.full + '.';
    if (x.key === 'runs') { var eb = easyBike('sw-runs', 10, 'Easy bike', 'Heart rate 125 to 145', was + ' No running with your back at 3 or more.'); eb.runs = runInfo(x); eb.item = x.item; eb.why = 'back'; return eb; }
    if (x.key === 'squat') return plainLift('sw-squat', 'Goblet squat to the bench', '8 to 12 reps, bell at the chest', 3, 20, 8, 'reps', was);
    if (x.key === 'hipthrust' || x.key === 'bridge') return plainLift('sw-' + x.key, 'Floor glute bridge', '12 reps, one leg if easy', dow === 1 ? 3 : 2, null, 12, 'reps', was);
    if (x.key === 'rdl') return plainLift('sw-rdl', 'Cable pull-through', '10 to 12 reps, feel the glutes', 3, '', 10, 'reps', was + ' Rope on the low pulley.');
    if (x.key === 'carry') return plainLift('sw-carry', 'Side plank', '20 seconds a side', 2, null, 20, 'sec', was);
    if (x.key === 'split' || x.key === 'goblet') { x.name = x.full = 'Goblet split squat, foot low'; x.guide = 'Or step-ups on a low bench'; x.notes.unshift(was); return x; }
    if (x.kind === 'ride') { if (x.efforts || x.test) return easyBike('sw-ride', x.sets[0].min, 'Easy ride', 'No hard efforts today', was + ' Handlebar higher, or sit more upright.'); x.guide = 'Handlebar higher, sit upright'; }
    return x;
  }
  // a saved session on a day the programme has nothing for: only what was saved
  function bare(date) { return { date: date, dow: dowOf(date), src: null, plan: 'null', week: 0, type: '', practice: false, day: '', title: '', inPlan: false, kept: 'full', steps: [], start: null, end: null, pain: null, tight: '', foot: '', body: {}, at: 0 }; }
  // the plan a session belongs to: the one of its own time, so a change today never touches a session that is done
  function planOf(date) { var r = REAL.sessions[date], e = r && r.end ? Date.parse(r.end) : null; return D.dayAt(dowOf(date), e != null && isFinite(e) ? e : date < today() ? new Date(date + 'T23:59:59').getTime() : null); }
  function planKey(date) { return JSON.stringify(planOf(date)); }
  function build(date, kept) {
    var day = planOf(date); if (!day) return null; var dow = day.src, wd = dowOf(date), as = !day.items && dow === wd && !day.name, f = fillFor(date, dow); if (!f) return null; var s = f.s, steps = [], items = dow ? f.items.slice() : [], rides = f.cardio.slice(), ts = {};
    if (dow && f.run) steps.push(runStep(f.run, T.footwearRule(sessionsBefore(date).map(function (d) { return REAL.sessions[d]; }), date, f.run)));
    items.filter(function (z) { return z.testOnly; }).forEach(function (z) { steps.push(liftStep(z, date)); });
    var used = {}; if (dow) s.lifts.forEach(function (x) { if (x.cardio) { var c = rides.shift(); if (c) steps.push(rideStep(c)); return; } for (var i = 0; i < items.length; i++) if (items[i].name === x.name && !items[i].testOnly && !used[i]) { used[i] = 1; steps.push(liftStep(items[i], date)); break; } });
    var GAP = { 'cable notch': [/^(cable)$/, 'The size of one cable notch is not set yet (Settings). Type the new weight yourself.'], 'dumbbell weight': [/^(db)$/, 'The dumbbell handle weight is not set yet (Settings). Type what you load, handle included.'], 'dumbbell floor': [/^(db)$/, 'One dumbbell step down. Not below the handle plus one 2.5 kg plate on each end.'], 'dumbbell maximum': [/^(db)$/, 'The next step is above your heaviest dumbbell, so the weight stays.'] };
    steps.forEach(function (x) { var id = x.kind === 'run' ? 'runs' : x.kind === 'ride' ? (x.key === 'finisher' ? 'finisher' : 'ride') : x.testOnly ? '' : x.key, e = D.TWIN[id] && D.ex(D.TWIN[id]); x.p = id; x.load = x.kind !== 'ride' && !!(e && e.back); ts[id || 'test'] = x; });
    var list = day.items || D.programmeItems(dow), n = {};
    if (day.items) { steps = steps.filter(function (x) { return x.testOnly && list.some(function (it) { return it.p; }); });   // the pull-up test of the test week has no line of its own in the day, so it stays while anything of the programme does
      list.forEach(function (it) { var x; if (!it.p) x = ownStep(it, date); else if ((x = ts[it.p])) { x = clone(x); if (it.sets) { var want = Math.max(1, it.sets - (f.type === 'lighter' ? 1 : 0)); while (x.sets.length < want) { var c = clone(x.sets[x.sets.length - 1]); c.test = false; x.sets.push(c); } x.sets = x.sets.slice(0, want); } if (it.rest != null) { x.rest = it.rest; x.restBy = 'mine'; } } if (x) { n[x.id] = (n[x.id] || 0) + 1; if (n[x.id] > 1) x.id += ':' + n[x.id]; steps.push(x); x.item = list.indexOf(it); } }); }
    else steps.forEach(function (x) { list.some(function (it, i) { if (it.p === x.p) { x.item = i; return true; } }); });
    if (kept === 'swap') steps = steps.map(function (x) { var i = x.item, s2 = x.own ? (x.must === RUN ? easyBike('sw-' + x.id, 10, 'Easy bike', 'Heart rate 125 to 145', 'In place of: ' + x.full + '. No running with your back at 3 or more.') : x.load ? gentle(x, dow, date) : x) : swapStep(x, dow); s2.item = i; s2.load = false; return s2; });
    if (kept === 'walk') steps = [easyBike('walk', 20, 'Easy walk or upright ride', 'No weights today', 'Your back is at 4 to 6: easy walking or an upright easy ride only.')];
    if (kept === 'minimum') {
      if (dow === 3) steps = [easyBike('min-ride', 20, 'Easy ride or brisk walk', 'Warm-up included', 'The short version of Wednesday.')];
      else if (dow === 5) { var r5 = easyBike('min-ride', 17, 'Short bike', '3 hard x 1 min, 2 easy between', '5 minutes easy, 3 hard efforts of 1 minute with 2 minutes easy between, 5 minutes easy.'); r5.efforts = { n: 3, len: 1, easy: 2 }; steps = [r5]; }
      else { var bug = steps.filter(function (x) { return x.key === 'deadbug'; })[0], two = steps.filter(function (x) { return x.kind === 'lift' && !x.testOnly && x !== bug; }).slice(0, 2); two.forEach(function (x) { if (x.plain) { x.sets = x.plain; x.id += ':20'; x.testKey = ''; x.backoff = false; x.guide = x.range[0] + ' to ' + x.range[1] + ' reps, stop when you could do 2 more'; x.notes = x.notes.filter(function (q) { return !/test/i.test(q); }); } x.sets = x.sets.slice(0, 2); if (x.left != null) { x.left = x.leftNow = 2; if (!x.sets[0].test) x.guide = x.guide.replace(/could do \d+ more/, 'could do 2 more'); } });
        if (bug) { bug.sets = bug.sets.slice(0, 1); bug.guide = 'One set, ' + bug.guide; } else bug = plainLift('deadbug', 'Dead bug', 'One set, 8 is only a starting number', 1, null, 8, 'reps', 'The programme names one set and no number of reps.');
        steps = [easyBike('min-warm', 2, 'Bike warm-up', 'Easy, 2 minutes', 'The short version starts here.'), plainLift('birddog', 'Bird-dog', 'One set, 8 is only a starting number', 1, null, 8, 'reps', 'The programme names one set and no number of reps.'), bug].concat(two); }
    }
    f.gaps.forEach(function (g) { if (GAP[g]) steps.forEach(function (x) { if (x.kind === 'lift' && !x.own && (x.db ? 'db' : x.cable ? 'cable' : '').match(GAP[g][0])) { x.gap = GAP[g][1]; x.notes.unshift(x.gap); } }); });
    steps.forEach(function (x) { held(R.put(x, f.type), date); });
    return { date: date, dow: wd, src: dow, plan: planKey(date), week: f.week, type: f.type, practice: f.practice, day: as ? s.day : NAMES[wd], title: as ? s.title : D.titleOf(day), inPlan: true, kept: kept, steps: steps, start: null, end: null, pain: null, tight: '', foot: '', body: {}, at: 0 };
  }
  // what the filled numbers of a day were made from: the sessions before it. When one of them is entered or corrected later, the numbers he has not touched are filled in again.
  var madeOf = null, madeOn = {};   // worked out once for each read of the saved sessions
  function made(date) { if (madeOf !== REAL) { madeOf = REAL; madeOn = {}; } if (madeOn[date]) return madeOn[date]; var s = JSON.stringify(sessionsBefore(date).map(function (d) { return REAL.sessions[d]; })), h = 5381, i; for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return madeOn[date] = s.length + ':' + h; }
  // RULE: the version he chose belongs to the day (st.chose). Only his own press changes it, never a change of the day, the plan, the equipment or another session.
  function get(date) {
    var ss = st.days[date], r = REAL.sessions[date] || null, t = recText(date), from = made(date), want = (st.chose || {})[date]; if (ss && ss.from !== from && ss.sig === t) { if (ss.end && !ss.again || !(anyDone(ss) || typedAny(ss))) { delete st.days[date]; ss = null; } else { var w0 = JSON.stringify(record(ss)); if (planOf(date)) merge(ss, ss.kept); if (ss.base === w0) ss.base = JSON.stringify(record(ss)); ss.from = from; ss.plan = planKey(date); } }
    if (ss && ss.plan == null) ss.plan = planKey(date);
    if (ss && ss.plan !== planKey(date)) { if (ss.used && (anyDone(ss) || ss.kept !== 'full' || typedAny(ss)) && ss.sig === t && !(ss.end && !ss.again)) { if (planOf(date)) { var was = JSON.stringify(record(ss)); merge(ss, ss.kept); if (ss.base === was) ss.base = JSON.stringify(record(ss)); } ss.plan = planKey(date); } else { delete st.days[date]; ss = null; } }   // he changed the day in the middle of it: what is ticked stays, the rest follows the new plan
    if (ss && ss.used && ss.sig === t && (anyDone(ss) || ss.used === today())) return ss;   // what he typed, as long as the saved session is still the one it belongs to
    if (ss && !ss.used && ss.sig === t && ss.made === today()) return ss;
    ss = build(date, !r && want || 'full'); if (!ss && !r) return null; ss = ss || bare(date); if (r) { ss = restore(ss, r); if (want && ss.inPlan && ss.kept !== want) merge(ss, want); }
    ss.fresh = !r; ss.from = from; ss.sig = t; ss.made = today(); ss.base = JSON.stringify(record(ss)); st.days[date] = ss; return ss;
  }
  function less(o, ks) { var n = {}; Object.keys(o).forEach(function (k) { if (ks.indexOf(k) < 0) n[k] = clone(o[k]); }); return n; }
  // how many saved things have no place in this version of the day
  function misfit(s, r) {
    var free = s.steps.slice(), k = 0; function take(fn) { for (var i = 0; i < free.length; i++) if (fn(free[i])) { free.splice(i, 1); return; } k++; }
    (r.exercises || []).forEach(function (e) { var key = e.key || F.keyOf(e.name), t = tested(e.sets); take(function (x) { return x.kind === 'lift' && x.key === key && !!x.testOnly === !!e.testOnly && (x.testOnly || tested(x.sets) === t); }); });
    (r.cardio || []).forEach(function (c) { take(function (x) { return x.kind === 'ride' && !x.runs && (x.key === c.kind || (x.test && c.test)); }); });
    if (r.runs) take(function (x) { return x.kind === 'run' || (r.runs.swap && x.runs); }); return k;
  }
  function tested(l) { return (l || []).some(function (z) { return z.test; }); }
  // a session already saved for this day opens with its ticks. Anything saved that this version does not know is carried along and written back.
  function restore(s, r) {
    var kept = r.version && KEPT[r.version] ? r.version : r.kept; if (s.inPlan && kept && kept !== 'full' && KEPT[kept]) { var v2 = build(s.date, kept); if (misfit(v2, r) <= misfit(s, r)) s = v2; else s.kept = kept; } else if (KEPT[kept]) s.kept = kept;
    if (!s.inPlan) { var p = String(r.day || '').split(': '); s.day = p[0]; s.title = p.slice(1).join(': '); s.week = r.week == null ? 0 : r.week; s.practice = !!r.practice; }
    s.more = less(r, ['exercises', 'cardio', 'runs', 'body', 'tests', 'version']); s.tests = clone(r.tests || {});
    var took = [];
    (r.exercises || []).concat(r.cardio || []).forEach(function (e) { if (e.instead) s.steps.some(function (x, i) { if (x.id === e.instead && !x.orig) { soften(s, i); return true; } }); });   // the gentler one he took that day
    (r.exercises || []).forEach(function (e) {
      var k = e.key || F.keyOf(e.name), all = (e.sets || []).concat(e.warmups || []), can = k ? s.steps.filter(function (q) { return q.kind === 'lift' && q.key === k && !!q.testOnly === !!e.testOnly && took.indexOf(q) < 0; }) : [], x = can.filter(function (q) { return tested(q.sets) === tested(e.sets); })[0] || can[0] || null, unit = all.some(function (z) { return z.sec != null && z.sec !== ''; }) ? 'sec' : 'reps';
      if (x && x.unit !== unit && all.some(function (z) { return z.reps || z.sec; })) x = null;
      if (!x) { x = plainLift('was-' + took.length + '-' + (k || 'x'), e.name, 'Saved before', 0, all.some(function (z) { return +z.kg > 0; }) ? 0 : null, 0, unit, 'From the session saved on this phone.'); x.key = k; x.left = x.leftNow = null; x.testOnly = !!e.testOnly; s.steps.push(x); }
      x.nth = took.length; took.push(x); x.more = less(e, ['sets', 'warmups', 'filled']); if (e.filled != null) x.was = e.filled; x.saved = true; if (x.key === 'pullup' && e.name && !x.testOnly) x.name = e.name;
      if (all.some(function (z) { return +z.kg > 0; }) && !x.hasKg) x.hasKg = true;
      var shape = all.some(function (z) { return z.n != null; });
      all.forEach(function (z, i) { var n = shape && z.n != null ? z.n : i, was; if (x.sets[n] && x.sets[n].done) n = x.sets.length; was = x.sets[n]; while (x.sets.length < n) x.sets.push({ kg: '', v: '', test: false, warm: false, done: false, last: null });
        x.sets[n] = { kg: z.kg == null ? '' : z.kg, v: z[x.unit] == null ? '' : z[x.unit], f: was && was.f, test: !!z.test, warm: !!z.warmup, done: true, last: was ? was.last : null, more: less(z, ['kg', x.unit, 'n', 'test', 'warmup', 'left']) }; if (z.left != null) { x.leftNow = z.left; if (x.left == null) x.left = z.left; } });
    });
    (r.cardio || []).forEach(function (c) { var can = s.steps.filter(function (q) { return q.kind === 'ride' && took.indexOf(q) < 0 && (c.after === 'runs' ? !!q.runs : !q.runs) && (q.key === c.kind || (q.test && c.test)); }), x = can.filter(function (q) { return String(q.sets[0].min) === String(c.min); })[0] || can[0];
      if (!x && c.after === 'runs' && r.runs) { x = easyBike('sw-runs', 10, 'Easy bike', 'Heart rate 125 to 145', 'After the runs.'); x.runs = less(r.runs, ['secs', 'shoes']); x.why = 'back'; s.steps.push(x); } if (!x) { x = easyBike('was-ride-' + took.length, '', c.name || 'Ride', 'Saved before', 'From the session saved on this phone.'); x.key = c.kind; x.hr = [c.hrLo, c.hrHi]; s.steps.push(x); } x.nth = took.length; took.push(x); x.more = less(c, ['min', 'km', 'hr', 'filled', 'efforts']); if (c.filled != null) x.was = c.filled; x.saved = true; x.sets[0] = Object.assign(x.sets[0], { min: c.min == null ? '' : c.min, km: c.km == null ? '' : c.km, hr: c.hr == null ? '' : c.hr, done: true }); if (c.hrLo && c.hrHi) x.hr = [c.hrLo, c.hrHi]; if (c.efforts) { x.efforts = clone(c.efforts); if (x.eff0) x.guide = effWord(x.efforts); } });
    if (r.runs) { s.oldRuns = clone(r.runs); var hit = false; if (!r.runs.swap && !s.steps.some(function (x) { return x.kind === 'run'; })) { var fr = s.inPlan && build(s.date, 'full'); if (fr) s.steps = fr.steps.filter(function (x) { return x.kind === 'run'; }).concat(s.steps); } s.steps.forEach(function (x, i) { if (hit) return; if (x.kind === 'run') { hit = true; if (r.runs.swap) { bikeForRuns(s, i, r.runs.swap); s.steps[i].sets[0].done = true; return; } x.sets.forEach(function (z, j) { z.sec = (r.runs.secs || [])[j]; if (z.sec == null) z.sec = ''; z.shoe = (r.runs.shoes || [])[j] || 'shoes'; z.done = !!r.runs.done || !!(r.runs.ran || [])[j]; }); } else if (x.runs && r.runs.swap) { hit = true; x.why = r.runs.swap; x.sets[0].done = true; } }); s.runsShown = hit; s.tight = r.runs.tight || ''; s.foot = r.runs.pain || ''; }
    s.pain = r.painAfter == null ? null : r.painAfter; s.body = clone(r.body || {}); s.start = r.start || null; s.end = r.end || null; s.at = nextStep(s); return s;
  }
  function effWord(e) { return e.n + ' hard x ' + e.len + ' min, ' + e.easy + ' easy between'; }
  // Changing the version never loses anything he logged, typed or added: a set or an exercise the new version leaves out is put aside whole (hidden sets, ss.away) and comes back as it was.
  // An exercise with logged sets that the new version leaves out stays at the top with those sets, as in the real app.
  function touched(z) { return z.done || z.typed || z.added; }
  function keyOfStep(x) { return x.id === 'runs-bike' ? 'runs' : x.of || x.id; }
  function whole(x) { x.sets.concat(x.hidden || []).forEach(function (z, n) { if (z.o == null) z.o = n; }); if (x.hidden) { x.sets = x.sets.concat(x.hidden).sort(function (a, b) { return a.o - b.o; }); delete x.hidden; } return x; }
  function setKept(ss, kept) { var c = st.chose = st.chose || {}, ds; c[ss.date] = kept; while ((ds = Object.keys(c).sort()).length > 60) delete c[ds[0]]; if (kept !== ss.kept) merge(ss, kept); }
  // an exercise this version leaves out follows its line in his day as long as it has one, so the rest that stays when he takes it out is the newest he chose
  function follow(ss, x) { var i = x.kind === 'lift' ? R.slot(ss, x) : -1, it = i < 0 ? null : D.items(ss.dow)[i]; if (!it) return; if (x.own) { x.rest = it.rest != null ? it.rest : (D.ex(it.x) || x).rest; return; } if (it.rest != null) { x.rest = it.rest; x.restBy = 'mine'; } else if (x.restBy === 'mine') { x.restBy = ''; R.put(x, ss.type); } }
  function merge(ss, kept) {
    var n = build(ss.date, kept); if (!n) return; var plan = kept === ss.kept, all = {}, order = [], away = [], extra = []; ss.tests = record(ss).tests;   // a test he took back stays taken back
    ss.steps.concat(ss.away || []).forEach(function (x) { var k = keyOfStep(whole(x)); if (!all[k]) order.push(k); all[k] = x; });
    var shown = n.steps.map(function (m) {
      var k = keyOfStep(m), x = all[k], y, d2;
      // the test lift and its plain two sets of the 20-minute version ('squat' and 'squat:20') are one exercise: what is ticked in one goes on in the other
      if (/:20$/.test(k) && (y = all[k.slice(0, -3)]) && y.key === m.key && y.sets.some(function (z) { return z.done; })) { delete all[k.slice(0, -3)]; d2 = y.sets.filter(function (z) { return z.done; }).length; y.hidden = y.sets.filter(function (z) { return !z.done && ++d2 > 2; }); if (y.hidden.length) y.sets = y.sets.filter(function (z) { return y.hidden.indexOf(z) < 0; }); else delete y.hidden; y.item = m.item; return y; }
      if ((y = all[k + ':20']) && y.key === (x || m).key && y.sets.some(function (z) { return z.done; })) { x = x || whole(m);   // not when one of them is the gentler exercise: a ticked set stays the exercise he did
        y.sets.filter(function (z) { return z.done; }).forEach(function (z) { z.added = true; z.o = 1 + Math.max.apply(null, x.sets.map(function (q) { return q.o; })); x.sets.push(z); }); delete all[k + ':20']; all[k] = x; }
      if (!x && m.id === 'sw-runs' && (y = all.runs) && y.id === 'runs-bike' && y.sets[0].done) { delete all.runs; y.item = m.item; return y; }   // the easy bike in place of the runs is ticked already
      if (!x) return whole(m); delete all[k]; if (x === m) return m;   // only its 20-minute sets were known: they stand under the full ones now, once
      x.item = m.item; if (x.id !== m.id) return x; if (x.restBy !== 'mine' || R.slot(ss, x) >= 0) { x.rest = m.rest; x.restBy = m.restBy; }   // his own time stays when he took the exercise out of his day and this version has it all the same
     
      var want = m.sets.length, mine = x.sets.filter(function (z) { return !z.added; }).length, at = 0; if (mine < want) m.sets.slice(mine).forEach(function (z) { z.o = 1 + Math.max.apply(null, [-1].concat(x.sets.map(function (q) { return q.o; }))); x.sets.push(z); });
      var hide = x.sets.filter(function (z) { if (z.added) return false; at++; return at > want && !touched(z); }); if (hide.length) { x.sets = x.sets.filter(function (z) { return hide.indexOf(z) < 0; }); x.hidden = hide; }
      if (x.leftNow === x.left) x.leftNow = m.leftNow; x.left = m.left; x.sets.forEach(function (z, j) {   // the numbers as they would be filled in now, on the sets he has not touched
        var o = m.sets[z.o != null && z.o < m.sets.length ? z.o : Math.min(j, m.sets.length - 1)]; if (z.done || z.mine || z.typed || z.added || !o || !!o.test !== !!z.test) return; ['kg', 'v', 'min'].forEach(function (k) { var f = z.f ? z.f[k] : undefined; if (o[k] != null && String(z[k] == null ? '' : z[k]) === String(f == null ? '' : f)) z[k] = o[k]; }); if (o.f) z.f = clone(o.f); z.own = o.own; if (o.asks) z.asks = o.asks; else delete z.asks; });
      if (m.kind === 'lift') x.must = m.must;
      if (!x.saved) { x.name = m.name; x.full = m.full; } x.notes = m.notes; if (!x.edited) x.guide = m.guide; return x;
    });
    order.forEach(function (k) { var x = all[k]; if (!x) return; follow(ss, x); var d = x.sets.filter(function (z) { return z.done; }); if (!d.length) return away.push(x); if (d.length < x.sets.length) { x.hidden = x.sets.filter(function (z) { return !z.done; }); x.sets = d; } extra.push(x); });
    ss.kept = kept; ss.src = n.src; if (plan) { ss.day = n.day; ss.title = n.title; } ss.steps = extra.concat(shown); ss.away = away; ss.at = nextStep(ss);
  }

  // ---- sets
  function isDone(x) { return x.sets.every(function (z) { return z.done; }); }
  function doneN(x) { return x.sets.filter(function (z) { return z.done && !z.warm; }).length; }
  function workN(x) { return x.sets.filter(function (z) { return !z.warm; }).length; }
  function nextSet(x) { for (var i = 0; i < x.sets.length; i++) if (!x.sets[i].done) return i; return -1; }
  function nextStep(ss) { for (var i = 0; i < ss.steps.length; i++) if (!isDone(ss.steps[i])) return i; return -1; }
  function counts(ss) { var d = 0, t = 0; ss.steps.forEach(function (x) { d += doneN(x); t += workN(x); }); return { done: d, total: t }; }
  function lacks(x, z) { return x.kind !== 'lift' ? '' : x.needKg && (z.kg === '' || z.kg == null) ? 'kg' : (z.v === '' || z.v == null || !(z.v > 0)) ? 'v' : ''; }
  function setNum(x, i, k, val) {
    var z = x.sets[i]; z[k] = val; z.mine = true; if (k === 'kg' && val === '') return; if (k === 'kg') { if (i > 0) z.typed = true;
      x.sets.forEach(function (o, j) { if (j <= i || o.done || o.typed) return; o.kg = x.backoff && i === 0 && z.test ? Math.max(20, Math.floor(val * 0.8 / 5 + 1e-9) * 5) : (x.backoff && z.test ? o.kg : val); }); }
  }
  // a typed weight that looks like a slip: more than half as much again, and at least 20 kg more. He is asked once, never stopped.
  function far(v, was) { return was > 0 && v > was * 1.5 && v - was >= 20; }
  function addSet(x) { var l = x.sets[x.sets.length - 1], c; if (l.test) l = (x.hidden || []).filter(function (z) { return !z.test; })[0] || l; c = clone(l); if (l.test && x.backoff && n0(c.kg) > 0) c.kg = Math.min(c.kg, Math.max(20, floor5(c.kg * 0.8)));   // a set added after a test set is an ordinary one
    c.done = false; delete c.more; delete c.f; c.test = false; c.warm = false; c.added = true; c.typed = false; c.o = 1 + Math.max.apply(null, x.sets.concat(x.hidden || []).map(function (z, n) { return z.o == null ? n : z.o; })); x.sets.push(c); }

  // ---- the record: the shape the app has saved since 17/12/2026 (tests/record.test.js makes records with that version and compares)
  function same(z, k) { return !z.f || z.f[k] === '' || z.f[k] == null || String(z[k]) === String(z.f[k]); }
  function asFilled(x) {   // "filled": every number is still the one the app filled in
    if (x.kind === 'ride') return same(x.sets[0], 'min') && x.hr[0] === (x.hr0 || x.hr)[0] && x.hr[1] === (x.hr0 || x.hr)[1] && (!x.eff0 || ['n', 'len', 'easy'].every(function (k) { return x.eff0[k] === x.efforts[k]; }));
    return x.sets.concat(x.hidden || []).every(function (z) { return same(z, 'kg') && same(z, 'v'); }) && (x.left == null || x.leftNow === x.left);
  }
  // a saved exercise keeps its mark until he changes one of its numbers
  function filled(x) { if (!x.saved || x.mine || x.sets.some(function (z) { return z.mine; })) return !/^was-/.test(x.id) && asFilled(x); return x.was == null ? asFilled(x) : x.was; }
  var TESTS = { squat: 'Squat 5-rep best (kg)', bench: 'Bench press 5-rep best (kg)', pullup: 'Strict pull-ups (reps), or bar rows if you have no bar', km: '20-minute ride: distance (km)', hr: '20-minute ride: average heart rate (bpm)' };
  function testOf(x) { return x.testKey || (/^(squat|bench|pullup)$/.test(x.key) && tested(x.sets) ? x.key : ''); }
  function record(ss) {
    var rec = Object.assign({ id: 'session-' + ss.date, day: ss.day + ': ' + ss.title, week: ss.week, practice: ss.practice, source: 'Phone' }, clone(ss.more || {}), { date: ss.date, kept: ss.kept === 'walk' ? 'minimum' : ss.kept, exercises: [], cardio: [], painAfter: ss.pain, tests: {} });
    if (ss.kept === 'walk') rec.version = 'walk'; if (ss.start) rec.start = ss.start; else delete rec.start; if (ss.end) rec.end = ss.end; else delete rec.end;
    var old = ss.oldRuns, ran = !!old && !ss.runsShown && !old.swap && (!!old.done || (old.ran || []).some(Boolean)) || ss.steps.some(function (x) { return x.kind === 'run' && x.sets.some(function (z) { return z.done; }); }), hasRuns = false, nth = new Map();   // what was saved keeps its order; what is new comes after it. Runs he ticked that this screen cannot show (the day left his plan) count as run: an easy bike stands beside them, never in their place
    ss.steps.forEach(function (x) {
      if (x.kind === 'run' || x.runs) hasRuns = true;
      var all = x.sets.map(function (z, n) { return { z: z, n: z.o == null ? n : z.o }; }), d = all.filter(function (q) { return q.z.done; }); if (!d.length) return;
      if (x.kind === 'run') { var R = x.sets.concat(x.hidden || []).sort(function (a, b) { return (a.o || 0) - (b.o || 0); }), bare_ = R.some(function (z) { return z.shoe !== 'shoes'; }); rec.runs = { step: x.stepName, runs: R.length, dist: x.dist, effort: x.effort, rest: x.restWord, shoes: R.map(function (z) { return z.shoe; }), secs: R.map(function (z) { return z.sec; }), tight: ss.tight, swap: '', pain: bare_ ? ss.foot : '', level: bare_ ? x.fw.level : 0, done: d.length === R.length }; if (d.length < R.length) rec.runs.ran = R.map(function (z) { return !!z.done; }); return; }
      if (x.kind === 'ride') {
        if (x.runs) { var two = !ran && !!rec.runs; if (!ran && !two) rec.runs = ss.oldRuns && ss.oldRuns.swap === x.why ? clone(ss.oldRuns) : { step: x.runs.step, runs: x.runs.runs, dist: x.runs.dist, effort: x.runs.effort, rest: x.runs.rest, shoes: [], secs: [], tight: '', swap: x.why || 'other', pain: '', level: 0, done: false }; if (!ran && !two) return; }
        var z0 = d[0].z, after = x.runs ? { name: x.full, after: 'runs' } : {}, nn = function (v) { return v === '' || v == null ? null : v; }, c = Object.assign({ type: x.ctype || 'Cycling', kind: x.key }, x.own ? { name: x.full } : after, x.instead ? { instead: x.instead } : {}, x.more || {}, { min: nn(z0.min), km: nn(z0.km), hr: nn(z0.hr) }); if (x.hr[0] != null) { c.hrLo = x.hr[0]; c.hrHi = x.hr[1]; }
        if (x.efforts) c.efforts = clone(x.efforts); if (x.test) { c.test = true; if (c.km != null) rec.tests[TESTS.km] = c.km; if (c.hr != null) rec.tests[TESTS.hr] = c.hr; }
        c.filled = filled(x); nth.set(c, x.nth); rec.cardio.push(c); return;
      }
      var e = Object.assign({ name: x.key === 'pullup' ? x.name.replace(/ test$/, '') : x.full, key: x.key }, x.more || {}, { sets: [] }); if (!x.saved) { if (x.imp) e.implement = x.imp; if (x.testOnly) e.testOnly = true; if (x.instead) e.instead = x.instead; }
      d.forEach(function (q) { var z = q.z, w = Object.assign({}, z.more || {}, { kg: z.kg, n: q.n }); w[x.unit] = z.v; if (z.warm) { w.warmup = true; (e.warmups = e.warmups || []).push(w); return; } if (z.test) w.test = true; else if (x.leftNow != null) w.left = x.leftNow; e.sets.push(w); });
      if (!e.sets.length) return; e.filled = filled(x); nth.set(e, x.nth); rec.exercises.push(e);
      if (testOf(x)) { var t = e.sets.filter(function (z) { return z.test; })[0], tv = t && (testOf(x) === 'pullup' ? t.reps : t.kg); if (tv !== '' && tv != null) rec.tests[TESTS[testOf(x)]] = tv; }
    });
    if (!rec.runs && ss.oldRuns && !ss.runsShown) rec.runs = clone(ss.oldRuns); if (!rec.runs && ss.oldRuns && !ss.oldRuns.done && !ss.oldRuns.swap && !ss.oldRuns.ran) rec.runs = clone(ss.oldRuns); if (!hasRuns && ss.oldRuns) rec.runs = clone(ss.oldRuns);   // runs saved on a day that shows none now
    // a test result saved before stays unless its own set is on the screen and he took it back
    Object.keys(ss.tests || {}).forEach(function (k) { if (!(k in rec.tests) && !ss.steps.some(function (x) { var t = testOf(x); return x.test ? k === TESTS.km || k === TESTS.hr : t && TESTS[t] === k; })) rec.tests[k] = ss.tests[k]; });
    [rec.exercises, rec.cardio].forEach(function (l) { l.sort(function (a, b) { var i = nth.get(a), j = nth.get(b); return (i == null ? 1e3 : i) - (j == null ? 1e3 : j); }); });
    if (Object.keys(ss.body).length) rec.body = clone(ss.body);
    if (ss.inPlan) { if (ss.src !== ss.dow) rec.src = ss.src || 0; else delete rec.src; }   // which day of the programme this was; 0 is a day of his own
    return rec;
  }
  function best(rec, key, kind) { if (kind === 'ride') return Math.max.apply(null, [0].concat((rec.cardio || []).filter(function (c) { return c.kind === key; }).map(function (c) { return n0(c.km); }))); var e = exIn(rec, key); if (!e) return 0; var w = e.sets.some(function (z) { return +z.kg > 0; }); return Math.max.apply(null, [0].concat(e.sets.filter(function (z) { return !z.test && !z.warmup; }).map(function (z) { return w ? n0(z.kg) : n0(z.reps) || n0(z.sec); }))); }
  function summary(ss) {
    var r = record(ss), sets = 0, kg = 0, km = 0, news = [], before = Object.keys(REAL.sessions).filter(function (d) { return d !== ss.date; });
    function cmp(key, kind, name, unit) { var c = best(r, key, kind), p = Math.max.apply(null, [0].concat(before.map(function (d) { return best(REAL.sessions[d], key, kind); }))); if (p > 0 && c > p) news.push(name + ' ' + fnum(c) + ' ' + unit + ', was ' + fnum(p)); }
    r.exercises.forEach(function (e) { e.sets.forEach(function (z) { sets++; kg += n0(z.kg) * n0(z.reps); }); cmp(e.key, '', e.name, e.sets.some(function (z) { return +z.kg > 0; }) ? 'kg' : e.sets[0].sec != null ? 's' : 'reps'); });
    r.cardio.forEach(function (c) { km += n0(c.km); cmp(c.kind, 'ride', c.name || 'Ride', 'km'); });
    var runs = 0; ss.steps.forEach(function (x) { if (x.kind === 'run') runs = doneN(x); });
    return { secs: ss.start && ss.end ? Math.max(0, (Date.parse(ss.end) - Date.parse(ss.start)) / 1000) : null, sets: sets, kg: Math.round(kg), km: Math.round(km * 10) / 10, rides: r.cardio.length + (r.runs && r.runs.swap ? 1 : 0), runs: runs, news: news };
  }

  // the end of a session: now, on the day itself; the last tick when he presses Finish long after it. Correcting an old session never changes its length.
  function finish(ss) {
    var now = Date.now(), last = ss.lastLog ? Date.parse(ss.lastLog) : 0; if (ss.end && !ss.again) return;
    if (ss.date === today() && (!last || now - last < 2 * 3600e3)) ss.end = new Date(now).toISOString(); else if (last) ss.end = ss.lastLog; else if (!ss.end && ss.date === today()) ss.end = new Date(now).toISOString(); ss.again = false;
  }

  // the clock of a session: the first tick starts it, later ticks move its end; a tick made hours later corrects the session, it does not lengthen it
  function stamp(ss) {
    var now = Date.now(), prev = ss.lastLog || ss.start; if (ss.end && (ss.date !== today() || now - Date.parse(ss.end) > 3600e3)) return; if (prev && now - Date.parse(prev) > 6 * 3600e3) return;
    ss.lastLog = new Date(now).toISOString(); if (!ss.start) ss.start = ss.lastLog; if (ss.end) ss.again = true;
  }

  function dowOf(d) { return new Date(d + 'T12:00:00').getDay(); }
  // ---- the week and the front page
  function monday(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)); }
  function week() { var now = new Date(), m = monday(now); return [0, 1, 2, 3, 4, 5, 6].map(function (o) { var x = new Date(m.getFullYear(), m.getMonth(), m.getDate() + o), k = ymd(x); return !planOf(k) && !has(REAL.sessions[k]) ? null : { date: k, name: NAMES[x.getDay()], today: k === today(), done: has(REAL.sessions[k]), past: k < today() }; }).filter(Boolean); }
  function has(r) { return !!(r && ((r.exercises || []).length || (r.cardio || []).length || r.runs)); }
  function mainDay() { var d = new Date(); for (var i = 0; i < 7; i++) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i); if (D.day(x.getDay())) return ymd(x); } }
  function streak() { var have = {}, w, c = 0; Object.keys(REAL.sessions).filter(function (d) { return has(REAL.sessions[d]) || REAL.sessions[d].kept; }).concat(OLD.sessions.map(function (x) { return (x && x.date) || ''; })).forEach(function (s) { if (/^\d{4}-\d\d-\d\d/.test(s)) have[ymd(monday(new Date(s.slice(0, 10) + 'T12:00:00')))] = 1; }); w = monday(new Date()); if (!have[ymd(w)]) w.setDate(w.getDate() - 7); while (have[ymd(w)]) { c++; w.setDate(w.getDate() - 7); } return c; }
  function lastBody(date) { var d = sessionsBefore(date).filter(function (k) { return REAL.sessions[k].body; }).pop(); return d ? { date: d, b: clone(REAL.sessions[d].body) } : null; }
  function weekWord(ss) { return ss.practice ? 'Practice day, week 1 starts ' + dmy(T.DEFAULT.weekOne) : 'Week ' + ss.week + (ss.type === 'test' ? ', test week' : ss.type === 'lighter' ? ', lighter week' : ''); }
  function namesOf(date, kept) { var full = build(date, 'full').steps.map(function (x) { return x.name; }), n = build(date, kept).steps.map(function (x) { return x.name; }); return kept === 'swap' ? n.filter(function (x) { return full.indexOf(x) < 0; }) : n; }
  function dayTitle(date) { var a = planOf(date); if (!a) return ''; var t = D.titleOf(a); if (a.src !== 5 || t !== 'Bike intervals') return t; var b = build(date, 'full'); return b && b.steps.some(function (x) { return x.test; }) ? '20-minute ride test' : t; }
  // the body numbers belong to the programme's Monday; without that day, to the first day of his week
  function bodyDay() { var a = D.dows(); return a.filter(function (d) { return D.day(d).src === 1; })[0] || a[0]; }
  D.hook.ended = function (date) { var r = REAL.sessions[date], ss = st.days[date]; return Math.max(r && r.end ? Date.parse(r.end) : 0, ss && ss.end ? Date.parse(ss.end) : 0); };

  // the first saved record can arrive in the link after "#start=" (made on the PC, never published): sessions this phone does not have are added once
  function startLink(hash) {
    var m = /^#start=([A-Za-z0-9_-]+)$/.exec(hash || ''); if (!m) return null;
    try {
      var j = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/-/g, '+').replace(/_/g, '/'))))), n = 0; if (!j || j.app !== 'gym-log' || !Array.isArray(j.sessions)) throw new Error('not a start link');
      var bad = change(function (s) { j.sessions.forEach(function (x) { if (x && /^\d{4}-\d\d-\d\d$/.test(x.date) && !s.sessions[x.date]) { s.sessions[x.date] = x; had(s, x.date, JSON.stringify(x)); n++; } }); }); if (bad) return { kind: 'bad', text: bad };
      return { kind: 'ok', text: n ? 'Your starting numbers were added on this phone.' : 'Your starting numbers were already on this phone.' };
    } catch (e) { return { kind: 'bad', text: 'The starting numbers in this link could not be read. Nothing was added.' }; }
  }
  // every saved session as one file, for sending by hand
  function fileOf() { var all = Object.keys(REAL.sessions).sort().map(function (d) { return REAL.sessions[d]; }).filter(has); return { n: all.length, was: all.map(function (x) { return [x.date, JSON.stringify(x)]; }), text: JSON.stringify({ app: 'gym-log', version: 2, made: new Date().toISOString(), sessions: all }, null, 1) }; }
  // a day that changed after the file was made is not sent yet
  function markSent(was) { var t = new Date().toISOString(); return change(function (s) { was.forEach(function (w) { if (JSON.stringify(s.sessions[w[0]]) === w[1]) s.sent[w[0]] = t; }); }); }
  function isSent(r) { return !!REAL.sent[r.date] || (REAL.sentAs || {})[r.date] === sum(JSON.stringify(r)) || !!(window.GymSync && window.GymSync.isSent(r.date, r)); }
  function oldUnsent() { return OLD.sessions.filter(function (x) { return x && !OLD.sent[x.id]; }); }
  function markOldSent(ids) { var a = readKey(OLDKEY, true); if (!a.ok) return BAD; ids.forEach(function (id) { a.v.sent[id] = new Date().toISOString(); }); try { localStorage.setItem(OLDKEY, JSON.stringify(a.v)); } catch (e) { return FULL; } OLD = a.v; return ''; }
  function setPull(v, ss) { var bad = change(function (s) { s.pull = v; }); if (!bad && ss) ss.steps.forEach(function (x) { if (x.key === 'pullup') { x.name = v + (x.testOnly ? ' test' : ''); if (x.more) delete x.more.name; } }); Object.keys(st.days).forEach(function (d) { if (st.days[d] !== ss && !st.days[d].used) delete st.days[d]; }); return bad; }
  // after a change of the table of rests: only the rests of the open days. What he typed, ticked or chose there is not touched
  function rests() { Object.keys(st.days).forEach(function (d) { var ss = st.days[d]; ss.steps.concat(ss.away || []).forEach(function (x) { [x, x.orig].forEach(function (y) { if (y && y.restBy === 'table') R.put(y, ss.type); }); }); }); }
  // after a change in the equipment, days he has not touched are filled in again
  function refill() { Object.keys(st.days).forEach(function (d) { if (anyDone(st.days[d]) || typedAny(st.days[d])) st.days[d].from = ''; else delete st.days[d]; }); }

  window.GE = { takeAsked: takeAsked, far: far, ended: function (d) { return D.hook.ended(d) > 0; }, soften: soften, softName: softName, bodyDay: bodyDay, T: T, F: F, KEPT: KEPT, NAMES: NAMES, st: st, keep: keep, late: function () { return late; }, v: V, today: today, dmy: dmy, problem: function () { return problem; }, trouble: function () { return trouble; }, raw: function () { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }, finish: finish, stamp: stamp, has: has, setEquip: setEquip, setPull: setPull, refill: refill, rests: rests, startLink: startLink, fileOf: fileOf, markSent: markSent, isSent: isSent, oldUnsent: oldUnsent, markOldSent: markOldSent, oldBad: function () { return !!OLD.bad; }, effWord: effWord, load: load, fnum: fnum, n0: n0, equip: equip, pullName: pullName, hist: hist, get: get, build: build, setKept: setKept, isDone: isDone, doneN: doneN, workN: workN, nextSet: nextSet, nextStep: nextStep, counts: counts, lacks: lacks, setNum: setNum, addSet: addSet, record: record, summary: summary, week: week, mainDay: mainDay, streak: streak, dayTitle: dayTitle,
    past: function () { return Object.keys(REAL.sessions).sort().reverse().map(function (d) { return clone(REAL.sessions[d]); }); }, old: function () { return clone(OLD.sessions).reverse(); }, dow: dowOf, bikeForRuns: bikeForRuns, lastBody: lastBody, weekWord: weekWord, namesOf: namesOf };
})();
