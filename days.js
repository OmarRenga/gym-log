/* His own days and exercises (24/12/2026). No screen code here.
   'gym-plan-mine-v1' holds what he changed: which weekdays, what is in them, when, and exercises he added. Nothing saved there = the programme of 16/12/2026, as it is.
   The same three rules as the sessions: opening never writes; every write reads again first; missing is empty, unreadable stops the changing (the programme is shown) and is never written over.
   Each change keeps the one before it, so Undo takes them back one by one, also after the app was closed. A saved session is never touched from here.
   'was' keeps, for each weekday, the day as it stood before a change: a session of an earlier date opens with the plan it was done with. */
(function () {
  'use strict';
  var KEY = 'gym-plan-mine-v1', V = 1, L = window.GymList, F = window.Fill, P = window.GYM_PLAN, T = window.Training, KEEP = 40;
  var NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], WEEK = [1, 2, 3, 4, 5, 6, 0], BIKE = /bike|ride|interval/i;
  // the programme's lifts and what they are in the list: the same muscles, the same mark, the same gentler exercise. The numbers of these stay the programme's.
  var TWIN = { squat: 'back-squat', bench: 'bench-press', benchblock: 'bench-press', pullup: 'pull-up', hipthrust: 'hip-thrust', deadbug: 'dead-bug', sideplank: 'side-plank', bridge: 'bridge', rdl: 'romanian-deadlift', incline: 'db-incline', pulldown: 'lat-pulldown', pulldownblock: 'lat-pulldown', split: 'split-squat', goblet: 'goblet-split', carry: 'suitcase-carry', runs: 'run-easy', ride: 'ride-steady', finisher: 'ride-easy' };
  var LABEL = { squat: 'Back squat', bench: 'Bench press', benchblock: 'Bench press, light block', pullup: 'Pull-up or bar row', hipthrust: 'Hip thrust', deadbug: 'Dead bug', sideplank: 'Side plank', bridge: 'Glute bridge', rdl: 'Romanian deadlift', incline: 'Incline dumbbell press', pulldown: 'Lat pulldown', pulldownblock: 'Lat pulldown, light block', split: 'Rear-foot split squat', goblet: 'Goblet split squat', carry: 'Kettlebell carry', runs: 'Runs', finisher: 'Easy bike finish' }, RIDE = { 3: 'Easy ride', 5: 'Bike intervals' };
  // one gentler exercise for each muscle, for the exercises he adds himself
  var SOFT = { Chest: 'push-up-incline', Back: 'db-chest-row', Shoulders: 'db-press-seat', Biceps: 'db-curl-seat', Triceps: 'pushdown', Forearms: 'wrist-curl', Core: 'dead-bug', 'Lower back': 'bird-dog', Glutes: 'bridge', Quads: 'goblet-bench', Hamstrings: 'pull-through', Calves: 'calf-seat-db', Cardio: 'ride-easy', Stretch: 'cat-camel' };
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function pad(n) { return ('0' + n).slice(-2); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function now() { return new Date().toISOString(); }
  function plain() { var o = {}; [1, 3, 4, 5].forEach(function (d) { o[d] = { src: d, name: '', start: '16:00', min: 75, items: null }; }); return o; }
  function empty() { return { v: V, days: plain(), own: [], was: {}, undo: [] }; }
  var bad = false, S = empty(), hook = {};
  function okDay(d) { return d && typeof d === 'object' && (d.items === null || Array.isArray(d.items)) && /^\d\d:\d\d$/.test(d.start) && d.min > 0; }
  function read() {
    var t; try { t = localStorage.getItem(KEY); } catch (e) { return { ok: false }; } if (t === null || t === '') return { ok: true, v: empty() };
    try { var v = JSON.parse(t); if (!v || v.v !== V || !v.days || typeof v.days !== 'object' || !Object.keys(v.days).length || !Object.keys(v.days).every(function (k) { return /^[0-6]$/.test(k) && okDay(v.days[k]); }) || !Array.isArray(v.own) || !Array.isArray(v.undo) || !v.was || typeof v.was !== 'object') return { ok: false }; return { ok: true, v: v }; } catch (e) { return { ok: false }; }
  }
  function load() { var r = read(); bad = !r.ok; S = r.ok ? r.v : empty(); return r.ok; }
  load();
  var FULL = 'This phone could not keep the change: its storage is full or blocked.', BAD = 'Your own days cannot be read on this phone, so the programme is shown and nothing is written over them.';
  // RULE, a full phone: when a save does not fit, the oldest food record put aside goes and the save is tried again, until none is left. What he has just pressed is never what is dropped.
  function put(k, text) {
    var A = 'food-v1-asides', was = null; for (;;) { try { localStorage.setItem(k, text); return; } catch (e) { var v = null, t = null; try { t = localStorage.getItem(A); v = JSON.parse(t); } catch (e1) {} if (k === A || !v || !Array.isArray(v.list) || !v.list.length) { if (was !== null) { try { localStorage.setItem(A, was); } catch (e2) {} } throw e; } if (was === null) was = t; v.list.shift(); try { if (v.list.length) localStorage.setItem(A, JSON.stringify(v)); else localStorage.removeItem(A); } catch (e3) { throw e; } } }
  }
  // RULE, two windows: only the one he touched last writes, for sessions, days, food and half-done weighings. Nothing is merged between windows. The other one says so, and one press reads everything again and goes on here.
  var WIN = 'gym-window', me = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10), OTHER = 'Open in another window. Press to go on here.', doc = typeof document === 'undefined' ? null : document;
  function mine() { try { var o = localStorage.getItem(WIN); return !o || o === me; } catch (e) { return true; } }
  function take() { try { put(WIN, me); } catch (e) { try { localStorage.removeItem(WIN); } catch (e2) {} } }
  function cover() {
    if (!doc || !doc.body || doc.getElementById('other')) return; var b = doc.createElement('button'); b.id = 'other'; b.type = 'button'; b.innerHTML = '<b>Open in another window.</b><span>Press to go on here.</span>'; b.addEventListener('click', function () { take(); try { sessionStorage.setItem(WIN, '1'); } catch (e) {} location.reload(); }); doc.body.appendChild(b); try { b.focus(); } catch (e) {}
  }
  var pressed = false; if (doc) try { pressed = sessionStorage.getItem(WIN) === '1'; sessionStorage.setItem(WIN, ''); } catch (e) {}   // read again after his press on the cover
  if (!doc || pressed || doc.visibilityState !== 'hidden') take();
  if (doc && doc.addEventListener) {
    ['pointerdown', 'click', 'keydown', 'input', 'change'].forEach(function (n) { doc.addEventListener(n, function (ev) { if (mine() || (ev.target && ev.target.closest && ev.target.closest('#other'))) return; ev.stopImmediatePropagation(); if (ev.cancelable) ev.preventDefault(); cover(); }, true); });
    doc.addEventListener('visibilitychange', function (ev) { if (doc.visibilityState !== 'visible' || mine()) return; ev.stopImmediatePropagation(); cover(); }, true);
    window.addEventListener('storage', function (ev) { if (ev.key === WIN && !mine()) cover(); }); window.addEventListener('pageshow', function (ev) { if (ev.persisted) location.reload(); });   // a page kept by the phone's Back is an old one: read again
  }
  function write(v) { if (hook.before && !bad) hook.before(); try { put(KEY, JSON.stringify(v)); } catch (e) { return FULL; } S = v; if (hook.changed) hook.changed(whole); return ''; }
  var whole = false;   // "Back to my programme" is the one press that speaks for the whole week, also for days changed on the computer
  // one change: what = plain words for Undo; fn changes the copy and returns a reason to refuse, or nothing. Returns '' or the reason.
  function change(what, dows, fn) {
    if (!mine()) return OTHER; var r = read(); if (!r.ok) { bad = true; return BAD; } var v = r.v, before = { what: what, days: clone(v.days), own: clone(v.own), at: new Date().toISOString() }, no = fn(v); if (no) return no; if (JSON.stringify([before.days, before.own]) === JSON.stringify([v.days, v.own])) return '';
    v.undo.push(before); while (v.undo.length > KEEP) v.undo.shift(); mark(v, before.days); return write(v);
  }
  // one step for each day the plan changed; two changes on one day count as one unless he finished a session in between
  function mark(v, was) { var now = Date.now(), t = today(); WEEK.forEach(function (d) { if (JSON.stringify(was[d] || null) === JSON.stringify(v.days[d] || null)) return; var l = v.was[d] = v.was[d] || [], z = l[l.length - 1], n = new Date(z ? z.to : 0), same = z && n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate()) === t; if (same && !(hook.ended && hook.ended(t) > z.to)) return; l.push({ to: now, day: was[d] ? clone(was[d]) : null }); while (l.length > 60) l.shift(); }); }
  function dayAt(d, ms) { var l = S.was[d] || [], i; if (ms != null) for (i = 0; i < l.length; i++) if (ms < l[i].to) return l[i].day; return S.days[d] || null; }   // the day as it stood at that moment; without a moment, as it is now
  function undo() { if (!mine()) return OTHER; var r = read(); if (!r.ok) return BAD; var v = r.v, u = v.undo.pop(); if (!u) return 'There is nothing to undo.'; var was = v.days; v.days = u.days; v.own = u.own; mark(v, was); return write(v); }
  // a weekday's exercises as they stood before each of his changes since the start of a date, newest first: for whoever has to know what a line said last (rest.js), whichever version was on the phone then
  function stood(d, date) { var o = [], i, u, t; for (i = S.undo.length - 1; i >= 0; i--) { u = S.undo[i]; t = new Date(u.at); if (!(t >= new Date(date + 'T00:00:00'))) break; if (u.days[d]) o.push(itemsOf(u.days[d])); } return o; }
  function changes() { return S.undo.map(function (u) { var d = new Date(u.at); return { date: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), what: u.what }; }).reverse(); }
  function last() { return S.undo.length ? S.undo[S.undo.length - 1].what : ''; }
  // the programme of 16/12: the whole plan goes back; exercises he made stay in his list; Undo brings his days back. Unreadable days are put aside, not thrown away.
  function programme() { if (!mine()) return OTHER; if (bad) { try { localStorage.setItem(KEY + '-unreadable', localStorage.getItem(KEY) || ''); } catch (e) { return FULL; } whole = true; var w = write(empty()); whole = false; if (!w) bad = false; return w; } whole = true; var no = change('Back to my programme', null, function (v) { v.days = plain(); }); whole = false; return no; }
  function isPlain() { return JSON.stringify(S.days) === JSON.stringify(plain()); }

  // ---- the list
  function ex(id) { var a = S.own.concat(L.all); for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i]; return null; }
  function exOf(it) { if (it.p) return ex(TWIN[it.p]); return ex(it.x) || (it.ex ? Object.assign({ id: it.x, main: '', also: [], kit: [], how: '' }, it.ex) : null); }   // an exercise that left the list in an update keeps what the day knows of it
  function gentler(e) { return e && e.back ? ex(e.back) : null; }
  function kitWord(e) { return e.kit.map(function (k) { return L.kit[k] || k; }).join(', '); }
  function find(q) {   // { text, muscle, kit, away }: every word must be found; his own first, then in the order of the list
    var ws = String(q.text || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
    return S.own.concat(L.all).filter(function (e) { if (e.away && !q.away) return false; if (q.muscle && e.main !== q.muscle && !(q.also && e.also.indexOf(q.muscle) >= 0)) return false; if (q.kit && e.kit.indexOf(q.kit) < 0 && !(q.kit === 'dumbbells' && e.kit.indexOf('dumbbell') >= 0)) return false; var t = (e.name + ' ' + e.main + ' ' + e.also.join(' ') + ' ' + kitWord(e)).toLowerCase().replace(/[^a-z0-9 ]/g, ' '); return ws.every(function (w) { return t.indexOf(w) >= 0 || t.replace(/ /g, '').indexOf(w) >= 0; }); });
  }
  function addOwn(o) {   // { name, main, count, side, each, back: 'yes' | 'no' | 'unsure', run: 'yes' | 'no' } ; both are his press, never read from the name
    var name = String(o.name || '').replace(/\s+/g, ' ').trim().slice(0, 40); if (!name) return { bad: 'Give it a name first.' }; if (S.own.concat(L.all).some(function (e) { return e.name.toLowerCase() === name.toLowerCase(); })) return { bad: 'There is already an exercise called ' + name + '.' };
    var id = 'own-' + Date.now().toString(36), e = { id: id, name: name, main: o.main, also: [], kit: ['none'], count: o.count, sets: o.count === 'km' ? 1 : 3, lo: o.count === 'km' ? 20 : /sec/.test(o.count) ? 20 : 8, hi: o.count === 'km' ? 20 : /sec/.test(o.count) ? 40 : 12, rest: o.count === 'km' ? 0 : 60, how: 'Your own exercise.', own: 1 };
    if (o.side) e.side = 'side'; if (o.run === 'yes') e.run = 1; if (o.back !== 'no') e.back = SOFT[o.main] || 'dead-bug'; var no = change('Added ' + name + ' to your exercises', null, function (v) { v.own.push(e); }); return no ? { bad: no } : { id: id };
  }
  function dropOwn(id) { var e = ex(id); return change('Took ' + e.name + ' out of your exercises', null, function (v) { v.own = v.own.filter(function (x) { return x.id !== id; }); }); }   // days that use it keep their copy of what it is

  // ---- days
  function dows() { return WEEK.filter(function (d) { return S.days[d]; }); }
  function day(d) { return S.days[d] || null; }
  function programmeItems(src) { var o = [], pl = P.plan; if (src === 1 && pl.run) o.push({ p: 'runs' }); (pl.lifts[src] || []).forEach(function (x) { if (/^Running block/i.test(x.name)) return; o.push({ p: BIKE.test(x.name) ? (/finisher/i.test(x.name) ? 'finisher' : 'ride') : F.keyOf(x.name) }); }); return o; }
  function itemsOf(a) { return a ? a.items || (a.src ? programmeItems(a.src) : []) : []; }
  function items(d) { return itemsOf(S.days[d]); }
  function label(it, src) { return it.p ? it.p === 'ride' ? RIDE[src] || 'Ride' : LABEL[it.p] || it.p : (exOf(it) || {}).name || 'Exercise'; }
  var MAIN = { 1: [/^(runs|squat)$/, 'Runs and legs'], 3: [/^ride$/, 'Easy ride'], 4: [/^rdl$/, 'Hinge day'], 5: [/^ride$/, 'Bike intervals'] };
  function titleOf(a) { if (!a) return ''; if (a.name) return a.name; var m = MAIN[a.src]; return m && (!a.items || a.items.some(function (it) { return it.p && m[0].test(it.p); })) ? m[1] : 'My day'; }   // the programme's name only while its main exercise is still in the day
  function title(d) { return titleOf(S.days[d]); }
  function edit(d, what, fn) { return change(what, [d], function (v) { var a = v.days[d]; if (!a) return 'That day is not there any more.'; if (!a.items) a.items = a.src ? programmeItems(a.src) : []; return fn(a.items, a); }); }
  function clean(it, e) {   // whole, safe numbers for one of his own items
    var n = function (v, lo, hi, d) { v = Math.round(parseFloat(v)); return isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; }; it.sets = e.count === 'km' ? 1 : n(it.sets, 1, 12, e.sets); it.lo = n(it.lo, 1, 600, e.lo); it.hi = Math.max(it.lo, n(it.hi, 1, 600, it.lo)); it.rest = n(it.rest, 0, 900, e.rest);
    if (it.kg != null && it.kg !== '') { it.kg = Math.round(parseFloat(it.kg) * 100) / 100; if (!(it.kg > 0)) it.kg = ''; } else it.kg = ''; it.ex = { name: e.name, count: e.count }; if (e.side) it.ex.side = e.side; if (e.each) it.ex.each = 1; if (e.back) it.ex.back = e.back; if (e.main) it.ex.main = e.main; if (e.run) it.ex.run = 1; return it;
  }
  function make(id, o) { var e = ex(id); return clean(Object.assign({ x: id, sets: e.sets, lo: e.lo, hi: e.hi, rest: e.rest, kg: '' }, o || {}), e); }
  function on(d) { return ' (' + NAMES[d] + ')'; }
  function add(d, id, o) { var e = ex(id); if (!e) return 'That exercise is not in the list.'; return edit(d, 'Added ' + e.name + on(d), function (l) { if (l.length >= 25) return 'That is 25 exercises already.'; l.push(make(id, Object.assign({ kgOn: o && o.kg ? now() : '' }, o))); }); }
  function replace(d, i, id, o) { var e = ex(id), was = items(d)[i]; if (!e || !was) return 'That exercise is not there any more.'; return edit(d, 'Put ' + e.name + ' in place of ' + label(was, S.days[d].src) + on(d), function (l) { l[i] = make(id, Object.assign({ kgOn: o && o.kg ? now() : '' }, o)); }); }
  function remove(d, i) { var was = items(d)[i]; if (!was) return 'It is already out.'; return edit(d, 'Took out ' + label(was, S.days[d].src) + on(d), function (l) { l.splice(i, 1); }); }
  function move(d, i, by) { var l0 = items(d), j = i + by; if (!l0[i] || !l0[j]) return ''; return edit(d, 'Moved ' + label(l0[i], S.days[d].src) + on(d), function (l) { var t = l[i]; l[i] = l[j]; l[j] = t; }); }
  function wasNumbers(it, o) {   // the numbers as they were, for What I changed
    if (it.p) return o.lo == null && o.hi == null && o.kg == null ? (o.sets != null ? ', sets was ' + (it.sets || 'the programme’s') : '') + (o.rest != null ? ', rest was ' + (it.rest != null ? it.rest + ' s' : 'the programme’s') : '') : ', was the programme’s numbers';
    var u = /sec/.test((exOf(it) || {}).count) ? 'seconds' : (exOf(it) || {}).count === 'km' ? 'minutes' : 'reps', n = { sets: 'sets', lo: u + ' from', hi: u + ' to', kg: 'weight', rest: 'rest' }; return Object.keys(n).filter(function (k) { return o[k] != null && String(o[k]) !== String(it[k]); }).map(function (k) { return ', ' + n[k] + ' was ' + (it[k] === '' || it[k] == null ? 'not set' : it[k] + (k === 'kg' ? ' kg' : k === 'rest' ? ' s' : '')); }).join('');
  }
  // numbers. A lift of the programme keeps the programme's weights and reps; he changes its sets and rest. With his own reps or weight it becomes his own exercise, and the programme stops moving its numbers.
  function numbers(d, i, o) {
    var was = items(d)[i]; if (!was) return 'That exercise is not there any more.'; return edit(d, 'Changed ' + label(was, S.days[d].src) + on(d) + wasNumbers(was, o), function (l) {
      var it = l[i]; if (it.p) { if (!LIFT(it.p)) return 'The programme sets these numbers week by week. Put another exercise in its place to choose your own.'; if (o.lo == null && o.hi == null && o.kg == null) { if (o.sets != null) it.sets = Math.max(1, Math.min(12, Math.round(o.sets))); if (o.rest != null) it.rest = Math.max(0, Math.min(900, Math.round(o.rest))); return; } l[i] = make(TWIN[it.p], Object.assign({ kgOn: o.kg ? now() : '' }, o)); return; }
      if (o.kg != null && String(o.kg) !== String(it.kg)) o.kgOn = now(); Object.assign(it, o); clean(it, exOf(it)); });
  }
  function LIFT(p) { return !/^(runs|ride|finisher)$/.test(p); }
  function rename(d, name) { name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 30); return change('Renamed ' + NAMES[d], [d], function (v) { v.days[d].name = name; }); }
  function times(d, start, min) { var m = /^(\d{1,2}):(\d{2})$/.exec(start), h = m && +m[1], q = m && +m[2]; if (!m || h > 23 || q > 59) return 'The hour is from 0 to 23, the minutes from 0 to 59.'; if (!(min >= 5 && min <= 300)) return 'A session is 5 to 300 minutes.'; if (h * 60 + q + min > 1439) return 'It would end after midnight.'; var a0 = S.days[d]; return change('Changed the time' + on(d) + (a0 ? ', was ' + a0.start + ', ' + a0.min + ' minutes' : ''), [d], function (v) { v.days[d].start = pad(h) + ':' + pad(q); v.days[d].min = Math.round(min); }); }
  function free() { return WEEK.filter(function (d) { return !S.days[d]; }); }
  function addDay(d) { return change('Added ' + NAMES[d], [d], function (v) { if (v.days[d]) return NAMES[d] + ' is a training day already.'; v.days[d] = { src: null, name: '', start: '16:00', min: 60, items: [] }; }); }
  function removeDay(d) { return change('Took out ' + NAMES[d], [d], function (v) { if (!v.days[d]) return ''; if (Object.keys(v.days).length === 1) return 'Keep at least one training day.'; delete v.days[d]; }); }
  function copyDay(d, to) { return change('Copied ' + NAMES[d] + ' to ' + NAMES[to], [to], function (v) { if (v.days[to]) return NAMES[to] + ' is a training day already.'; v.days[to] = clone(v.days[d]); }); }
  // to a free weekday it moves; to a taken one the two change places
  function moveDay(d, to) { return change((S.days[to] ? 'Swapped ' + NAMES[d] + ' and ' : 'Moved ' + NAMES[d] + ' to ') + NAMES[to], [d, to], function (v) { var a = v.days[d], b = v.days[to]; if (!a) return 'That day is not there any more.'; v.days[to] = a; if (b) v.days[d] = b; else delete v.days[d]; }); }
  // the programme keeps two days between the runs and the Romanian deadlift (sections 1 and 4): one line when his days do not
  function close() { var run = [], rdl = []; dows().forEach(function (d) { items(d).forEach(function (it) { if (it.p === 'runs' || it.x === 'run-easy' || (it.x && (exOf(it) || {}).run)) run.push(d); if (it.p === 'rdl' || /deadlift/.test(it.x || '') || it.x === 'good-morning' || it.x === 'db-rdl') rdl.push(d); }); }); return run.some(function (a) { return rdl.some(function (b) { var g = Math.abs(a - b); return Math.min(g, 7 - g) < 2; }); }); }
  function endOf(a) { var m = +a.start.slice(0, 2) * 60 + +a.start.slice(3) + a.min; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }

  // ---- the times of one date, by the rules the computer uses too (gym-plan.js): 30/12/2026 and 04/01/2027 start at 16:30 while that weekday still has the programme's start; his own start wins
  function endBy(a) { var e = endOf(a); return e > '23:59' ? '23:59' : e; }
  function timesOn(date, a) { var d = new Date(date + 'T12:00:00').getDay(), t = {}; a = a || S.days[d]; if (!a) return null; t[d] = [a.start, endBy(a)]; return T.timesOn({ days: [d], times: t }, date); }
  function moved(d) { var a = S.days[d], now = today(); return a ? Object.keys(T.MOVES).sort().filter(function (x) { var t = x >= now && new Date(x + 'T12:00:00').getDay() === d && timesOn(x, a); return t && t.start !== a.start; }).map(function (x) { var t = timesOn(x, a); return x.slice(8) + '/' + x.slice(5, 7) + ' ' + t.start + ' to ' + t.end; }) : []; }   // the dates ahead of a weekday that have another time, in words
  // what the computer needs to know of his days: t = the text to compare and send, { weekday: [start, end, name] } with a name only when the day is not the programme's own; at = his last change; null while his days cannot be read
  // Always from the phone's storage, never from what this window has in mind: a second window that is behind must not send the old days again
  function forPC() {
    var r = read(), o = {}, m = 0; if (!r.ok) return null; Object.keys(r.v.days).sort().forEach(function (d) { var a = r.v.days[d]; o[d] = [a.start, endBy(a), a.src === +d && !a.items && !a.name ? '' : titleOf(a)]; });
    r.v.undo.forEach(function (u) { m = Math.max(m, Date.parse(u.at) || 0); }); Object.keys(r.v.was).forEach(function (d) { (r.v.was[d] || []).forEach(function (w) { m = Math.max(m, +w.to || 0); }); }); var same = JSON.stringify(r.v.days) === JSON.stringify(plain()), u = r.v.undo; return { t: JSON.stringify(o), at: m, plain: same, back: same && (!u.length || u[u.length - 1].what === 'Back to my programme') };
  }

  window.GD = { v: 25, timesOn: timesOn, moved: moved, forPC: forPC, put: put, win: { mine: mine, take: take, cover: cover, OTHER: OTHER }, hook: hook, dayAt: dayAt, titleOf: titleOf, isLift: LIFT, programmeItems: programmeItems, bad: function () { return bad; }, load: load, isPlain: isPlain, dows: dows, day: day, items: items, title: title, label: label, exOf: exOf, ex: ex, gentler: gentler, kitWord: kitWord, find: find, addOwn: addOwn, dropOwn: dropOwn, own: function () { return S.own; }, add: add, replace: replace, remove: remove, move: move, numbers: numbers, rename: rename, times: times, free: free, addDay: addDay, removeDay: removeDay, copyDay: copyDay, moveDay: moveDay, undo: undo, last: last, stood: stood, changes: changes, programme: programme, close: close, endOf: endOf, TWIN: TWIN, NAMES: NAMES, WEEK: WEEK, BAD: BAD };
})();
