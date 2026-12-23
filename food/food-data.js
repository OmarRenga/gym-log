/* Food: what is kept on this phone, and what the pages ask of it (24/12/2026). No screen code. The sums are in food-rules.js.
   'food-v1' holds everything of his: presses, meals he changed or made, pots, foods, settings, the shopping. The rules of the gym app: opening never writes; every write reads again first; missing is empty.
   Damaged: the copy from the day before opens by itself, the damaged text is put aside, and the page says so. A press carries a copy of the figures of that moment, so weighing a meal again never changes the past.
   His weight, waist and lifts are read from the gym app's own sessions and never written. */
(function () {
  'use strict';
  var R = window.FoodRules, T = window.FoodSheets, small = T.small, KEY = 'food-v1', PREV = 'food-v1-day-before', ASIDE = 'food-v1-asides', GYM = 'ttc-gym-session-v1', FOODS = null, START = null, said = '';
  var BLANK = { v: 1, log: [], meals: {}, own: [], pots: {}, foods: {}, me: {}, kg: [], raises: [], okw: {}, set: { start: 7, usual: 3, factor: 1.55 }, home: {}, shop: { picks: {}, extra: [], got: {} }, hist: [], copied: '' };
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  var good = T.good;
  function text(k) { return localStorage.getItem(k); }
  // { ok, v } ; empty when nothing was ever saved
  function read(k) { var t; try { t = text(k); } catch (e) { return { why: 'blocked' }; } if (t === null || t === '') return { ok: true, none: true, v: clone(BLANK) }; try { var v = JSON.parse(t); return good(v) ? { ok: true, v: v } : { why: 'unreadable' }; } catch (e) { return { why: 'unreadable' }; } }
  var FULL = 'This phone could not keep the last press. Copy to the computer now, then free some space.', S = clone(BLANK), blocked = false;
  function load() {
    var a = read(KEY); if (a.ok) { S = a.v; return; } if (a.why === 'blocked') { blocked = true; said = 'This phone is not letting the app keep anything. Open it from its icon, not in a private window.'; return; }
    var b = read(PREV); S = b.ok ? b.v : clone(BLANK); said = b.ok && !b.none ? 'Today’s record could not be read. This is the copy from the day before.' : 'The food record could not be read. It is put aside, and the app starts again from the first day.';
    try { localStorage.setItem(KEY + '-unreadable', text(KEY)); localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { said = FULL; }
  }
  // the one way to write: what = plain words for the list of changes, or '' for a press
  function change(what, fn) {
    if (blocked) return said; var a = read(KEY); if (!a.ok) { load(); return said; } var v = a.v, no = fn(v); if (no) return no; if (what) { v.hist.push({ t: Date.now(), what: what }); while (v.hist.length > 200) v.hist.shift(); }
    try { var t = text(KEY), day = today(v); if (t && v.kept !== day) { put(PREV, t); v.kept = day; } put(KEY, JSON.stringify(v)); } catch (e) { return FULL; } S = v; made = null; return '';
  }
  function put(k, t) { if (window.GD && window.GD.put) window.GD.put(k, t); else localStorage.setItem(k, t); }   // on a full phone the oldest record put aside gives way (days.js)
  function stamp(o, ks) { var n = Date.now(); o.up = Object.assign({}, o.up); ks.forEach(function (k) { o.up[k] = n; }); return o; }   // when he set each figure: bringing an older record back keeps the ones set since
  function today(v) { return R.dayOf(Date.now(), (v || S).set.start); }

  // ---- foods, pots and meals: the list that came with the app, with his changes over it
  var made = null;
  function all() {
    return made || (made = T.all(FOODS, START, S));
  }
  function meal(id) { return all().meals.filter(function (m) { return m.id === id; })[0] || null; }
  function food(id) { return all().book.get(id); }
  function foodList(q, pots) {   // every word must be found, in English or Arabic; his own first
    var ws = String(q || '').toLowerCase().split(/\s+/).filter(Boolean), l = Object.keys(S.foods).map(function (id) { return Object.assign({ id: id, mine: 1 }, S.foods[id]); }).concat(all().pots.map(function (p) { return Object.assign({ pot: 1 }, p); }), Object.keys(FOODS).filter(function (id) { return !S.foods[id]; }).map(function (id) { return Object.assign({ id: id }, FOODS[id]); }));
    return l.filter(function (f) { if (f.pot && pots === false || f.gone) return false; var t = (R.fullName(f) + ' ' + (f.ar || '')).toLowerCase(); return ws.every(function (w) { return t.indexOf(w) >= 0; }); });
  }
  function usualHour() { var o = {}; S.log.forEach(function (e) { var d = new Date(e.t), h = (d.getHours() + 24 - S.set.start) % 24; (o[e.meal] = o[e.meal] || []).push(h); }); Object.keys(o).forEach(function (k) { o[k].sort(function (a, b) { return a - b; }); o[k] = o[k][Math.floor(o[k].length / 2)]; }); return o; }
  // his meals by the hour he usually eats them, nearest to now first; the ones he never pressed after them, in the order of the list
  function mealList(q, who) {
    var ws = String(q || '').toLowerCase().split(/\s+/).filter(Boolean), h = usualHour(), now = (new Date().getHours() + 24 - S.set.start) % 24, far = function (m) { return h[m.id] == null ? 99 : Math.abs(h[m.id] - now); }, b = all().book;
    return all().meals.filter(function (m) { if (m.hidden || (who && m.who !== who)) return false; var t = (m.name + ' ' + m.parts.map(function (x) { try { return b.get(x[0]).en; } catch (e) { return ''; } }).join(' ')).toLowerCase(); return ws.every(function (w) { return t.indexOf(w) >= 0; }); }).map(function (m, i) { return { m: m, i: i }; }).sort(function (a, c) { return far(a.m) - far(c.m) || a.i - c.i; }).map(function (x) { return x.m; });
  }

  // ---- his body, from the gym app's Monday numbers and what he typed here
  function gym() { try { return T.sessions(JSON.parse(text(GYM) || '{}')); } catch (e) { return []; } }
  function mondays() { return T.mondays(gym(), S.kg); }
  function height() { if (S.me.cm > 0) return S.me.cm; var h = gym().filter(function (r) { return r.body && +r.body.height > 0; }).pop(); return h ? +h.body.height : 0; }
  // the weights the ranges are made from. One more than 3 kg away from the one before is not used until he says it is right.
  function weights() { var out = [], ask = null, last = 0; mondays().forEach(function (x) { if (!(x.kg > 0)) return; if (x.kg < 30 || x.kg > 300 || (R.weightCheck(x.kg, last) && S.okw[x.date] !== x.kg)) { ask = { date: x.date, kg: x.kg, last: last }; return; } ask = null; last = x.kg; out.push({ date: x.date, kg: x.kg }); }); return { list: out, ask: ask }; }
  // worked out again from the first weight each time, so a weight he corrects leaves nothing behind. No edge goes down by itself.
  function ranges() {
    var w = weights().list, cm = height(), r = null, last = w[w.length - 1]; if (!last || !(cm > 0) || !S.me.born) return { need: [!last && 'weight', !(cm > 0) && 'height', !S.me.born && 'date of birth'].filter(Boolean), last: last };
    var ev = w.map(function (x) { return { d: x.date, kg: x.kg }; }).concat(S.raises.map(function (x) { return { d: x.date, raise: x.by }; })).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : (a.raise || 0) - (b.raise || 0); }), kg = 0;
    ev.forEach(function (e) { if (e.kg) kg = e.kg; if (!kg) return; r = R.ranges({ kg: kg, cm: cm, years: R.ageOn(S.me.born, e.d), factor: S.set.factor }, r, e.raise || 0); }); return { r: r, last: last, need: [] };
  }
  function daysSince(d) { return Math.round((Date.parse(today() + 'T12:00:00Z') - Date.parse(d + 'T12:00:00Z')) / 864e5); }
  // the main lifts: the best set of the last two weeks against the best of four to six weeks ago; his own version of a lift counts with the programme's
  var LIFTS = [['Back squat', /^(squat|x-back-squat)$/], ['Bench press', /^(bench|benchblock|x-bench-press)$/], ['Romanian deadlift', /^(rdl|x-romanian-deadlift)$/], ['Lat pulldown', /^(pulldown|pulldownblock|x-lat-pulldown)$/], ['Incline dumbbell press', /^(incline|x-db-incline)$/]];
  function lifts() { var g = gym(), t = today(), top = function (re, from, to) { var m = 0; g.forEach(function (r) { if (r.date <= R.shift(t, -to) || r.date > R.shift(t, -from)) return; (Array.isArray(r.exercises) ? r.exercises : []).forEach(function (e) { if (e && re.test(e.key || '')) (e.sets || []).forEach(function (z) { if (z && !z.warmup && +z.kg > 0 && +z.reps > 0) m = Math.max(m, R.best(+z.kg, +z.reps)); }); }); }); return m; }; return LIFTS.map(function (l) { return { name: l[0], now: top(l[1], 0, 14), then: top(l[1], 28, 42) }; }).filter(function (l) { return l.now || l.then; }); }
  // the training of a day: his own days in the gym app (days.js), else none
  function training(d) { var D = window.GD, x = D && D.dayAt(new Date(d + 'T12:00:00').getDay()); return x && D ? x.start : ''; }
  // a day gone by was a training day when a session with work in it is kept for it
  function trained(d) { return T.trained(gym()).indexOf(d) >= 0; }
  function soon(now) { var s = training(today()); if (!s) return ''; var h = new Date(now), m = h.getHours() * 60 + h.getMinutes(), a = +s.slice(0, 2) * 60 + +s.slice(3); return m >= a - 240 && m < a - 60 ? s : ''; }

  // ---- the day
  function at(now) { var rg = ranges(), d = R.day(S.log, today()), wk = R.week(S.log, today(), { usual: S.set.usual }); return { eaten: d.fig, pressed: d.meals, usual: S.set.usual, aim: rg.r ? rg.r.aim : 120, middle: rg.r ? rg.r.middle : 2450, short: wk.short, now: now, last: R.lastEaten(S.log), training: !!soon(now) }; }
  function next(n) { return R.eatNext(all().meals.filter(function (m) { return !m.broken; }), at(Date.now()), n || 3).map(function (x) { return x.meal; }); }
  function eat(id, x, day) {   // day: a day gone by, when he forgot to press; it is put at noon
    var m = meal(id); if (!m || m.broken) return { bad: 'This meal has a part that is not in the list any more. Open it and change that part.' }; var now = Date.now(), t = day && day !== today() ? new Date(day + 'T12:00:00').getTime() : now, twice = !day && R.twiceCheck(S.log, id, now), n = 0;
    var bad = change('', function (v) { v.log = R.press(v.log, m, t, { x: x || 1, start: v.set.start }); var e = v.log[v.log.length - 1]; n = e.n; if (day) { e.day = day; e.at = now; } }); return bad ? { bad: bad } : { n: n, twice: !!twice };
  }
  function takeBack(n) { return change('', function (v) { v.log = R.undo(v.log, n); }); }
  function size(n, x) { return change('', function (v) { v.log = R.resize(v.log, n, x); }); }
  function days(n) { var o = [], t = today(); for (var i = 0; i < n; i++) { var d = R.day(S.log, R.shift(t, -i)); d.state = R.dayState(d.meals, S.set.usual); o.push(d); } return o; }
  function away() { var l = S.log.reduce(function (m, e) { return e.day > m ? e.day : m; }, ''); return l && daysSince(l) >= 7; }

  // ---- changes
  function setMeal(id, o, what) { return change(what, function (v) { var i = v.own.map(function (m) { return m.id; }).indexOf(id); if (i >= 0) stamp(Object.assign(v.own[i], clone(o)), Object.keys(o)); else v.meals[id] = stamp(Object.assign({}, v.meals[id], clone(o)), Object.keys(o)); }); }
  function newId(p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  function addMeal(o) { var id = newId('m-'), bad = change('Made ' + o.name, function (v) { v.own.push(stamp(Object.assign({ id: id, who: 'cook' }, clone(o)), Object.keys(o))); }); return { bad: bad, id: id }; }
  function setPot(id, o) { var old = id && all().pots.filter(function (p) { return p.id === id; })[0]; id = id || newId('pot-'); var bad = change('Weighed the pot ' + o.en + (old ? ', was ' + old.parts.map(function (x) { return nameOf(x[0]) + ' ' + R.fmt(x[1]) + ' g'; }).join(', ') + ', ' + R.fmt(old.cooked) + ' g cooked' : ''), function (v) { v.pots[id] = stamp(Object.assign({}, v.pots[id], clone(o)), Object.keys(o)); }); return { bad: bad, id: id }; }
  function nameOf(id) { try { return food(id).en; } catch (e) { return 'a food not in the list'; } }
  function wasFood(old, o) { var a = []; if (!old) return ''; if (old.en !== o.en) a.push(old.en); R.KEYS.forEach(function (k) { var x = old.per100[k], y = o.per100[k]; if ((x == null ? null : x) !== (y == null ? null : y)) a.push(R.NAMES[k] + ' ' + (x == null ? 'not set' : R.fmt(x))); }); if ((old.usual || 100) !== (o.usual || 100)) a.push('ordinary portion ' + (old.usual || 100) + ' g'); return a.length ? ', was ' + a.join(', ') : ''; }
  function setFood(id, o) { var old = id && S.foods[id]; id = id || newId('f-'); var bad = change('Food ' + o.en + wasFood(old, o), function (v) { v.foods[id] = stamp(Object.assign({}, v.foods[id], clone(o)), Object.keys(o)); }); return { bad: bad, id: id }; }
  function setting(k, val, what) { return change(what, function (v) { if (k === 'cm' || k === 'born') v.me[k] = val; else v.set[k] = val; stamp(v, [k]); }); }
  function weight(kg) { var w = weights().list.pop(); return change('Weight ' + R.fmt(kg) + ' kg' + (w ? ', was ' + R.fmt(w.kg) : ''), function (v) { var d = today(v); v.kg = v.kg.filter(function (x) { return x.date !== d; }).concat({ date: d, kg: kg, at: Date.now() }); v.okw[d] = kg; }); }
  function weightRight(a) { return change('Weight of ' + a.date + ' is right', function (v) { v.okw[a.date] = a.kg; }); }
  function raise(by) { return change('Range raised by ' + by, function (v) { v.raises.push({ date: today(v), by: by, at: Date.now() }); }); }

  // ---- one file with everything, and back in
  function fileText() { var o = { app: 'food-and-gym', v: 1, made: new Date().toISOString(), food: S, gym: null, days: null, ranges: ranges().r || null }; try { o.gym = JSON.parse(text(GYM)); } catch (e) {} try { o.days = JSON.parse(text('gym-plan-mine-v1')); } catch (e) {} return JSON.stringify(o, null, 1); }
  function copied() { return change('', function (v) { v.copied = today(v); }); }
  function look(t) {   // what a file holds, before anything is changed
    var o; try { o = JSON.parse(String(t).replace(/^\uFEFF/, '')); } catch (e) { return { bad: 'This file cannot be read. Nothing was changed.' }; } if (!o || o.app !== 'food-and-gym' || !good(o.food)) return { bad: 'This is not a copy made by this app. Nothing was changed.' };
    var have = {}; gym().forEach(function (r) { have[r.date] = 1; }); var g = o.gym && o.gym.sessions && typeof o.gym.sessions === 'object' ? Object.keys(o.gym.sessions).filter(function (d) { return /^\d{4}-\d\d-\d\d$/.test(d) && !have[d]; }) : [], whole = g.filter(function (d) { return wholeSession(o.gym.sessions[d]); });
    return { o: o, made: o.made, presses: o.food.log.length, now: S.log.length, sessions: whole, damaged: g.length - whole.length, days: !!o.days && !text('gym-plan-mine-v1') };
  }
  // the gym app's own test of a session (engine.js, readKey): one damaged session put in would stop the gym app, so it is left out and he is told
  function wholeSession(x) { return !!x && typeof x === 'object' && !Array.isArray(x) && [x.exercises, x.cardio].every(function (l) { return l == null || Array.isArray(l); }) && (x.runs == null || typeof x.runs === 'object') && (x.exercises || []).concat(x.cardio || []).every(function (e) { return !!e && typeof e === 'object' && [e.sets, e.warmups].every(function (l) { return l == null || (Array.isArray(l) && l.every(function (z) { return !!z && typeof z === 'object'; })); }); }); }
  // ---- records put aside: whatever is replaced is kept whole first, the last five, each with the presses that only a file brought in its place ('brought'), so what he pressed here since can be told from them
  function keys(log) { var c = {}; return log.map(function (e) { var k = e.t + '|' + e.meal + '|' + e.day; c[k] = (c[k] || 0) + 1; return k + '|' + c[k]; }); }
  function setOf(l) { var o = {}; l.forEach(function (k) { o[k] = 1; }); return o; }
  function asideRaw() { var t = text(ASIDE), v; if (!t) return { list: [] }; try { v = JSON.parse(t); } catch (e) {} return v && v.v === 1 && Array.isArray(v.list) && v.list.every(function (a) { return a && a.at > 0 && typeof a.raw === 'string' && Array.isArray(a.brought); }) ? { list: v.list } : { list: [], bad: t }; }
  function opened(a) { try { var v = JSON.parse(a.raw); return good(v) ? v : null; } catch (e) { return null; } }
  function asides() { try { return asideRaw().list.map(function (a) { var v = opened(a); return v && { at: a.at, presses: v.log.length }; }).filter(Boolean).reverse(); } catch (e) { return []; } }
  function replaceWith(v, file) {   // the one way a whole record takes the place of another. Aside first; when anything does not fit on the phone, all stays as it was
    var was, before; try {
      was = text(KEY); before = text(ASIDE); if (was) {
        var r = asideRaw(), l = r.list, had = setOf([].concat.apply(keys(JSON.parse(was).log), l.map(opened).filter(Boolean).map(function (o) { return keys(o.log); }))), brought = file ? keys(v.log).filter(function (k) { return !had[k]; }) : [], last = l.length ? l[l.length - 1].at : 0; if (r.bad) localStorage.setItem(ASIDE + '-unreadable', r.bad);
        l = l.filter(function (a) { if (a.raw !== was) return true; brought = Object.keys(setOf(brought.concat(a.brought))); return false; }).concat({ at: Math.max(Date.now(), last + 1), raw: was, brought: brought }).slice(-5); while (l.length > 1 && l.reduce(function (n, a) { return n + a.raw.length; }, 0) > 1e6) l = l.slice(1);   // about a fifth of what a phone gives an app
        for (;;) { try { localStorage.setItem(ASIDE, JSON.stringify({ v: 1, list: l })); break; } catch (e) { if (l.length === 1) throw e; l = l.slice(1); } }
      } put(KEY, JSON.stringify(v));
    } catch (e) { try { if (before) localStorage.setItem(ASIDE, before); else if (before === null && text(ASIDE) !== null) localStorage.removeItem(ASIDE); } catch (e2) {} return FULL; } load(); made = null; return '';
  }
  // the record that was put aside comes back, and what he did himself since then stays: meals eaten, weights, meals and foods made, what he weighed
  function restore(at) {
    var l = asideRaw().list, i = l.map(function (a) { return a.at; }).indexOf(at), v = i >= 0 && opened(l[i]); if (!v) return 'This record cannot be read. Nothing was changed.'; var cur = read(KEY); if (!cur.ok) { load(); return said; }
    var later = l.slice(i + 1).map(opened).filter(Boolean).concat(cur.v), out = setOf([].concat.apply([], l.slice(i).map(function (a) { return a.brought; }))), have = setOf(keys(v.log)), d0 = R.dayOf(at, v.set.start), start = setOf(START.pots.map(function (p) { return p.id; }));
    var set = function (o) { return Object.keys((o && o.up) || {}).filter(function (k) { return o.up[k] > at; }); }, over = function (o, c) { var ks = set(c); ks.forEach(function (k) { o[k] = c[k]; }); if (ks.length) { o.up = Object.assign({}, o.up); ks.forEach(function (k) { o.up[k] = c.up[k]; }); } return o; }, newer = function (l, x, same) { return x.at > at || (x.at == null && x.date > d0 && !l.some(same)); };
    later.forEach(function (c) {
      var ks = keys(c.log); c.log.forEach(function (e, n) { if ((e.at || e.t) > at && !have[ks[n]] && !out[ks[n]]) { have[ks[n]] = 1; v.log.push(e); } });
      c.kg.forEach(function (x) { if (!newer(v.kg, x, function (y) { return y.date === x.date; })) return; v.kg = v.kg.filter(function (y) { return y.date !== x.date; }).concat(x); if (c.okw[x.date]) v.okw[x.date] = c.okw[x.date]; });
      c.raises.forEach(function (x) { var same = function (y) { return y.date === x.date && y.by === x.by && y.at === x.at; }; if (newer(v.raises, x, same) && !v.raises.some(same)) v.raises.push(x); }); c.hist.forEach(function (x) { if (x.t > at && !v.hist.some(function (y) { return y.t === x.t && y.what === x.what; })) v.hist.push(x); });
      set(c).forEach(function (k) { var b = k === 'cm' || k === 'born' ? 'me' : 'set'; v[b][k] = c[b][k]; stamp(v, []); v.up[k] = c.up[k]; });
      c.own.forEach(function (m) { if (!set(m).length) return; var k = v.own.map(function (y) { return y.id; }).indexOf(m.id); if (k >= 0) over(v.own[k], m); else v.own.push(m); }); Object.keys(c.meals).forEach(function (id) { if (set(c.meals[id]).length) v.meals[id] = over(v.meals[id] || {}, c.meals[id]); });
      ['pots', 'foods'].forEach(function (b) { Object.keys(c[b]).forEach(function (id) { if (set(c[b][id]).length) v[b][id] = v[b][id] || start[id] ? over(v[b][id] || {}, c[b][id]) : c[b][id]; }); }); (c.sheets || []).forEach(function (u) { if (u.t > at && !(v.sheets || []).some(function (y) { return y.t === u.t; })) v.sheets = (v.sheets || []).concat(u).slice(-5); });
      var need = function (parts) { (parts || []).forEach(function (x) { var id = x[0]; if (c.foods[id] && !v.foods[id]) v.foods[id] = c.foods[id]; else if (c.pots[id] && !v.pots[id] && !start[id]) { v.pots[id] = c.pots[id]; need(c.pots[id].parts); } }); }; v.own.forEach(function (m) { need(m.parts); }); Object.keys(v.meals).forEach(function (id) { need(v.meals[id].parts); }); Object.keys(v.pots).forEach(function (id) { need(v.pots[id].parts); });   // nothing he kept is left with a part missing
    });
    v.log = v.log.map(function (e, n) { return { e: e, n: n }; }).sort(function (a, b) { return a.e.t - b.e.t || a.n - b.n; }).map(function (x, n) { return Object.assign({}, x.e, { n: n + 1 }); }); v.hist.sort(function (a, b) { return a.t - b.t; }); return replaceWith(v);
  }

  function putBack(l) {   // the food record is replaced (what was here is put aside); gym sessions this phone does not have are added, none is replaced
    var no = replaceWith(l.o.food, true); if (no) return no;
    var raw, v, g = l.o.gym, days = !!l.o.days && !text('gym-plan-mine-v1'), more = []; try { raw = text(GYM); v = raw ? JSON.parse(raw) : { sessions: {}, sent: {} }; if (!v || !v.sessions || typeof v.sessions !== 'object' || Array.isArray(v.sessions)) throw new Error(); } catch (e) { return 'The food is back. The gym sessions on this phone cannot be read, so none was added.'; }
    // on a phone that has none of it yet: his days and his equipment too. What this phone has already is never replaced
    if (g && typeof g === 'object') more = Object.keys(g).filter(function (k) { return k !== 'sessions' && k !== 'sent' && v[k] == null; }); if (g && more.indexOf('equipSet1812') < 0) more = more.filter(function (k) { return ['handle', 'dbMax', 'cableStep'].indexOf(k) < 0; });   // a number he cleared here stays cleared
    try { if (l.sessions.length || more.length) { l.sessions.forEach(function (d) { if (!v.sessions[d]) v.sessions[d] = g.sessions[d]; }); more.forEach(function (k) { v[k] = g[k]; }); localStorage.setItem(GYM, JSON.stringify(v)); } if (days) localStorage.setItem('gym-plan-mine-v1', JSON.stringify(l.o.days)); } catch (e) { return FULL; } return '';
  }

  // ---- a spreadsheet changed on the computer: only the meals and foods in it are changed; what he ate stays. What each figure was is kept with it, for undoSheet
  function lookSheet(t) { return T.read(t, all(), S); }
  function takeSheet(r, skip) {   // skip: leave out what looked wrong
    var use = function (x) { return !(skip && x.asks.length); }, c = r.changed.filter(use), n = r.added.filter(use); if (!c.length && !n.length) return 'Nothing was changed.';
    return change('Spreadsheet: ' + c.concat(n).map(function (x) { return x.name; }).join(', ').slice(0, 300), function (v) {
      var u = { t: Date.now(), kind: r.kind, was: [], added: [] }, put = function (o, id, set) { var w = {}; Object.keys(set).forEach(function (k) { w[k] = [k in o, clone(o[k] === undefined ? null : o[k]), clone(set[k]), (o.up || {})[k] || 0]; }); u.was.push({ id: id, f: w }); return stamp(Object.assign(o, clone(set)), Object.keys(set)); };
      if (r.kind === 'foods') { c.forEach(function (x) { put(v.foods[x.id] = v.foods[x.id] || {}, x.id, x.set); }); n.forEach(function (x) { var id = newId('f-'); v.foods[id] = stamp(clone(x.set), Object.keys(x.set)); u.added.push(id); }); }
      else { c.forEach(function (x) { put(ownOr(v, x.id), x.id, x.set); }); n.forEach(function (x) { var id = newId('m-'); v.own.push(stamp(Object.assign({ id: id, who: 'cook' }, clone(x.set)), Object.keys(x.set))); u.added.push(id); }); }
      v.sheets = (v.sheets || []).concat(u).slice(-5);
    });
  }
  function ownOr(v, id) { var m = v.own.filter(function (x) { return x.id === id; })[0]; return m || (v.meals[id] = v.meals[id] || {}); }
  // the last spreadsheet and nothing else: each figure it changed goes back unless he changed it again himself; a new meal he has eaten since is hidden, a new food that a meal uses stays
  function sheetLast() { return (S.sheets || [])[(S.sheets || []).length - 1] || null; }
  function undoSheet() {
    var u = sheetLast(), left = []; if (!u) return { bad: 'There is nothing to undo.', left: left }; var bad = change('Took back the spreadsheet of ' + T.dmy(R.dayOf(u.t, 0)), function (v) {
      var top = (v.sheets || [])[(v.sheets || []).length - 1]; if (!top || top.t !== u.t) return 'This was changed in another window. Look again.'; v.sheets.pop();
      top.was.forEach(function (w) { var o = top.kind === 'foods' ? v.foods[w.id] : ownOr(v, w.id); if (!o) return; Object.keys(w.f).forEach(function (k) { var x = w.f[k]; if (JSON.stringify(o[k]) !== JSON.stringify(x[2])) return left.push(o.en || o.name || (meal(w.id) || {}).name || w.id); if (x[0]) o[k] = x[1]; else delete o[k]; if (o.up) { if (x[3]) o.up[k] = x[3]; else delete o.up[k]; if (!Object.keys(o.up).length) delete o.up; } }); if (top.kind !== 'foods' && v.meals[w.id] && !Object.keys(v.meals[w.id]).length) delete v.meals[w.id]; });
      top.added.forEach(function (id) {
        if (top.kind === 'foods') { var used = function (m) { return (m.parts || []).some(function (x) { return x[0] === id; }); }; if (!v.foods[id]) return; if (v.own.some(used) || Object.keys(v.meals).some(function (k) { return used(v.meals[k]); }) || Object.keys(v.pots).some(function (k) { return used(v.pots[k]); }) || v.shop.extra.some(function (x) { return x.food === id; })) return left.push(v.foods[id].en); delete v.foods[id]; delete v.home[id]; return; }
        if (v.log.some(function (e) { return e.meal === id; })) { ownOr(v, id).hidden = true; return; } v.own = v.own.filter(function (m) { return m.id !== id; }); delete v.shop.picks[id];
      });
    }); return { bad: bad, left: Object.keys(setOf(left)) };
  }
  function sheets() { return { meals: T.mealsOut(all()), eaten: T.eatenOut(S), foods: T.foodsOut(S), gym: T.gymOut(gym()) }; }

  window.FD = { v: 21, init: function (foods, start) { FOODS = foods.foods; START = start; load(); }, load: function () { made = null; load(); }, S: function () { return S; }, said: function () { return said; }, R: R, change: change, today: today, all: all, meal: meal, food: food, foodList: foodList, mealList: mealList, mondays: mondays, height: height, weights: weights, ranges: ranges, daysSince: daysSince, lifts: lifts, soon: soon, training: training, trained: trained, at: at, next: next, eat: eat, takeBack: takeBack, size: size, days: days, away: away, setMeal: setMeal, addMeal: addMeal, setPot: setPot, setFood: setFood, setting: setting, weight: weight, weightRight: weightRight, raise: raise, fileText: fileText, copied: copied, look: look, putBack: putBack, lookSheet: lookSheet, takeSheet: takeSheet, asides: asides, restore: restore, sheetLast: sheetLast, undoSheet: undoSheet, sheets: sheets, small: small };
})();
