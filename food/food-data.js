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
    if (window.GD && !window.GD.win.mine()) return; try { localStorage.setItem(KEY + '-unreadable', text(KEY)); localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { said = FULL; }
  }
  function other() { return window.GD && !window.GD.win.mine() ? window.GD.win.OTHER : ''; }   // the window he did not touch last writes nothing (days.js)
  // the one way to write: what = plain words for the list of changes, or '' for a press. Whatever fn changed carries the time of this press (stamp).
  function change(what, fn) {
    if (blocked) return said; var o = other(); if (o) return o; var a = read(KEY); if (!a.ok) { load(); return said; } var v = a.v, was = clone(v), now = Date.now(), no = fn(v, now); if (no) return no; stamp(was, v, now); if (what) { v.hist.push({ t: now, what: what }); while (v.hist.length > 200) v.hist.shift(); }
    var t, day = today(v), prev = v.kept !== day; try { t = text(KEY); v.kept = day; put(KEY, JSON.stringify(v)); } catch (e) { return FULL; } if (t && prev) try { put(PREV, t); } catch (e) {} S = v; made = null; return '';   // the press first, then the copy of the day before
  }
  function put(k, t) { if (window.GD && window.GD.put) window.GD.put(k, t); else localStorage.setItem(k, t); }   // on a full phone the oldest record put aside gives way (days.js)

  // ---- RULE, the food record: every entry carries the time of its last press, and the newest press wins. newest() is the one place where one record meets another:
  // putting a copy back, bringing back a record put aside, and through the same times a spreadsheet and each Undo. Nothing else replaces an entry.
  // 'up' holds those times: in a meal, a pot and a food one for each figure; in the record itself for his height, settings, what is at home and the shopping. 'gone' holds when something was taken out.
  // 'src' names the spreadsheet a figure came from, with the time of that figure: [spreadsheet, time]. After any other press the time differs, and then the figure is his own.
  var ENT = ['own', 'meals', 'pots', 'foods'];
  function srcOf(o, k) { var x = (o.src || {})[k]; return x && x[1] === (o.up || {})[k] ? x[0] : 0; }
  function setSrc(o, k, t) { o.src = Object.assign({}, o.src); if (t) o.src[k] = [t, o.up[k]]; else delete o.src[k]; if (!Object.keys(o.src).length) delete o.src; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function ents(v, b) { if (b !== 'own') return v[b]; var o = {}; v.own.forEach(function (m) { o[m.id] = m; }); return o; }
  function stamp(was, v, now) {
    v.up = v.up || {}; v.gone = v.gone || {}; var old = {}; was.log.forEach(function (e) { old[e.n] = e; });
    v.log.forEach(function (e) { var o = old[e.n]; if (!o) e.id = e.id || newId('e-'); if (!o || !same(o, e)) e.at = now; delete old[e.n]; }); Object.keys(old).forEach(function (n) { v.gone['log|' + eid(old[n])] = now; });
    ['kg', 'raises'].forEach(function (b) { v[b].forEach(function (x) { if (!was[b].some(function (y) { return same(x, y); })) x.at = now; }); });
    ['me', 'set', 'home', 'okw'].forEach(function (b) { Object.keys(Object.assign({}, was[b], v[b])).forEach(function (k) { if (!same(was[b][k], v[b][k])) v.up[b + '|' + k] = now; }); }); if (!same(was.shop, v.shop)) v.up.shop = now;
    ENT.forEach(function (b) { var A = ents(was, b), B = ents(v, b); Object.keys(B).forEach(function (id) { var a = A[id] || {}, o = B[id], up = null; Object.keys(Object.assign({}, a, o)).forEach(function (k) { if (k !== 'up' && k !== 'src' && k !== 'id' && !same(a[k], o[k])) { up = up || Object.assign({}, o.up); up[k] = now; } }); if (up) o.up = up; }); Object.keys(A).forEach(function (id) { if (!B[id]) v.gone[b + '|' + id] = now; }); });
    (v.sheets || []).forEach(function (u) { var o = (was.sheets || []).filter(function (y) { return y.t === u.t; })[0]; if (o && !same(o, u)) u.at = now; });   // only undoSheet says that one is taken back: the sixth last also leaves the list
    var g = Object.keys(v.gone); if (g.length > 1000) g.sort(function (a, b) { return v.gone[a] - v.gone[b]; }).slice(0, g.length - 1000).forEach(function (k) { delete v.gone[k]; });
  }
  // a press on figures: each one carries the time, also when he typed the same figure again
  function press(o, set, now) { Object.assign(o, clone(set)); o.up = Object.assign({}, o.up); Object.keys(set).forEach(function (k) { o.up[k] = now; }); return o; }
  function eid(e) { return e.id || e.t + '|' + e.meal + '|' + e.day; }
  function start(d, v) { return new Date(d + 'T' + ('0' + v.set.start).slice(-2) + ':00:00').getTime(); }   // an entry of an older version without a time counts as the start of its day
  function never(x, blank) { return same(x, blank) ? -1 : 0; }   // as it came with the app: anything he ever pressed goes before it
  // every single entry of a record as { key: { t, v } }
  function flat(v) {
    var o = {}, up = v.up || {}, seen = {}; v.log.forEach(function (e) { var k = eid(e); if (!e.id) { seen[k] = (seen[k] || 0) + 1; k += '|' + seen[k]; } o['log|' + k] = { t: e.at || e.t, v: e }; });
    v.kg.forEach(function (x) { o['kg|' + x.date] = { t: x.at || start(x.date, v), v: x }; }); v.raises.forEach(function (x) { o['raises|' + x.date + '|' + x.by + '|' + (x.at || '')] = { t: x.at || start(x.date, v), v: x }; });
    ['me', 'set', 'home', 'okw'].forEach(function (b) { Object.keys(v[b]).forEach(function (k) { o[b + '|' + k] = { t: up[b + '|' + k] || (b === 'okw' ? start(k, v) : never(v[b][k], (BLANK[b] || {})[k])), v: v[b][k] }; }); }); o.shop = { t: up.shop || never(v.shop, BLANK.shop), v: v.shop }; o.copied = { t: v.copied ? start(v.copied, v) : 0, v: v.copied };
    v.hist.forEach(function (x) { o['hist|' + x.t + '|' + x.what] = { t: x.t, v: x }; }); (v.sheets || []).forEach(function (x) { o['sheets|' + x.t] = { t: x.at || x.t, v: x }; });
    Object.keys(v.gone || {}).forEach(function (k) { if (/^(own|meals|pots|foods)\|/.test(k)) return; var a = o[k] || (/^log\|/.test(k) && o[k + '|1'] ? o[k = k + '|1'] : null); if (!a || a.t <= v.gone[k]) o[k] = { t: v.gone[k], gone: 1 }; }); return o;
  }
  function fieldTime(o, k, v) { return (o.up && o.up[k]) || (o.weighed && /^(parts|weighed|name|cooked)$/.test(k) ? start(o.weighed, v) : 0); }
  // base, with every entry of the other record that is newer and was pressed after 'since' (-Infinity: whenever)
  function newest(base, oth, since) {
    var a = flat(base), b = flat(oth), v = clone(base), pots = {}; START.pots.forEach(function (p) { pots[p.id] = 1; }); Object.keys(b).forEach(function (k) { if (b[k].t > since && (!a[k] || b[k].t > a[k].t)) a[k] = b[k]; });
    var list = function (p) { return Object.keys(a).filter(function (k) { return k.indexOf(p + '|') === 0 && !a[k].gone; }).map(function (k) { return clone(a[k].v); }); }, by = function (k) { return function (x, y) { return x[k] < y[k] ? -1 : x[k] > y[k] ? 1 : 0; }; };
    v.log = list('log').map(function (e, n) { return { e: e, n: n }; }).sort(function (x, y) { return x.e.t - y.e.t || x.n - y.n; }).map(function (x, n) { return Object.assign(x.e, { n: n + 1 }); }); v.kg = list('kg').sort(by('date')); v.raises = list('raises').sort(by('date')); v.hist = list('hist').sort(by('t')).slice(-200); v.sheets = list('sheets').sort(by('t')).slice(-5);
    v.up = {}; ['me', 'set', 'home', 'okw'].forEach(function (g) { v[g] = {}; Object.keys(a).forEach(function (k) { if (k.indexOf(g + '|') !== 0 || a[k].gone) return; v[g][k.slice(g.length + 1)] = clone(a[k].v); if (a[k].t > 0) v.up[k] = a[k].t; }); }); v.shop = clone(a.shop.v); if (a.shop.t > 0) v.up.shop = a.shop.t; v.copied = a.copied.v;
    v.gone = {}; Object.keys(a).forEach(function (k) { if (a[k].gone) v.gone[k] = a[k].t; }); [base, oth].forEach(function (r) { Object.keys(r.gone || {}).forEach(function (k) { if (/^(own|meals|pots|foods)\|/.test(k) && (r === base || r.gone[k] > since)) v.gone[k] = Math.max(v.gone[k] || 0, r.gone[k]); }); });
    ENT.forEach(function (g) {
      var A = ents(v, g), B = ents(oth, g), out = {}, over = g === 'meals' || g === 'pots'; Object.keys(A).concat(Object.keys(B)).forEach(function (id) {
        if (out[id]) return; var x = A[id], y = B[id], top = function (o, r) { return Object.keys(o).reduce(function (m, k) { return Math.max(m, fieldTime(o, k, r)); }, 0); }, r = x ? clone(x) : null;
        if (y && !x && top(y, oth) > since) { if (over && (g === 'meals' || pots[id])) { r = {}; Object.keys(Object.assign({}, y, y.up)).forEach(function (k) { if (k === 'up' || k === 'src' || fieldTime(y, k, oth) <= since) return; if (k in y) r[k] = clone(y[k]); r.up = r.up || {}; r.up[k] = fieldTime(y, k, oth); setSrc(r, k, srcOf(y, k)); }); } else r = clone(y); }
        else if (y && x) Object.keys(Object.assign({}, y, y.up)).forEach(function (k) { var ty = fieldTime(y, k, oth); if (k === 'up' || k === 'src' || k === 'id' || !((ty > since && ty > fieldTime(x, k, base)) || (since === -Infinity && k in y && !(k in x) && !(x.up || {})[k]))) return; if (k in y) r[k] = clone(y[k]); else delete r[k]; r.up = Object.assign({}, r.up); r.up[k] = ty; setSrc(r, k, srcOf(y, k)); });
        if (r && !(v.gone[g + '|' + id] >= top(r, base))) out[id] = r; });
      if (g === 'own') v.own = Object.keys(out).map(function (id) { return out[id]; }); else v[g] = out;
    });
    // a meal or a pot he kept never misses a part: a food or a pot in it comes along from the record it was in
    var need = function (parts) { (parts || []).forEach(function (x) { var id = x[0]; [oth, base].forEach(function (r) { if (r.foods[id] && !v.foods[id]) { v.foods[id] = clone(r.foods[id]); delete v.gone['foods|' + id]; } else if (r.pots[id] && !v.pots[id] && !pots[id]) { v.pots[id] = clone(r.pots[id]); delete v.gone['pots|' + id]; need(v.pots[id].parts); } }); }); };
    need(v.shop.extra.map(function (x) { return [x.food]; })); v.own.forEach(function (m) { need(m.parts); }); ['meals', 'pots'].forEach(function (g) { Object.keys(v[g]).forEach(function (id) { need(v[g][id].parts); }); });
    // a spreadsheet he took back stays taken back, also when an older record with its figures in it is the base
    var off = {}; [base, oth].forEach(function (r) { (r.sheets || []).forEach(function (u) { if (v.gone['sheets|' + u.t]) off[u.t] = u; }); }); var gone = Object.keys(off).map(function (t) { return clone(off[t]); }).sort(function (x, y) { return y.t - x.t; }), left = v.sheets;
    v.sheets = left.concat(gone); gone.forEach(function (u) { takeOut(v, u, v.gone['sheets|' + u.t], []); }); v.sheets = left; return v;   // all of them are there while one is taken out, so two taken back one after the other are both taken back (before)
  }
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
  function training(d) { var D = window.GD, x = D && D.dayAt(new Date(d + 'T12:00:00').getDay()); return x && D ? D.timesOn(d, x).start : ''; }
  // a day gone by was a training day when a session with work in it is kept for it
  function trained(d) { return T.trained(gym()).indexOf(d) >= 0; }
  function soon(now) { var s = training(today()); if (!s) return ''; var h = new Date(now), m = h.getHours() * 60 + h.getMinutes(), a = +s.slice(0, 2) * 60 + +s.slice(3); return m >= a - 240 && m < a - 60 ? s : ''; }

  // ---- the day
  function at(now) { var rg = ranges(), d = R.day(S.log, today()), wk = R.week(S.log, today(), { usual: S.set.usual }); return { eaten: d.fig, pressed: d.meals, usual: S.set.usual, aim: rg.r ? rg.r.aim : 120, middle: rg.r ? rg.r.middle : 2450, short: wk.short, now: now, last: R.lastEaten(S.log), training: !!soon(now) }; }
  function next(n) { return R.eatNext(all().meals.filter(function (m) { return !m.broken; }), at(Date.now()), n || 3).map(function (x) { return x.meal; }); }
  function eat(id, x, day) {   // day: a day gone by, when he forgot to press; it is put at noon
    var m = meal(id); if (!m || m.broken) return { bad: 'This meal has a part that is not in the list any more. Open it and change that part.' }; var now = Date.now(), t = day && day !== today() ? new Date(day + 'T12:00:00').getTime() : now, twice = !day && R.twiceCheck(S.log, id, now), n = 0;
    var bad = change('', function (v) { v.log = R.press(v.log, m, t, { x: x || 1, start: v.set.start }); var e = v.log[v.log.length - 1]; n = e.n; if (day) e.day = day; }); return bad ? { bad: bad } : { n: n, twice: !!twice };
  }
  function takeBack(n) { return change('', function (v) { v.log = R.undo(v.log, n); }); }
  function size(n, x) { return change('', function (v) { v.log = R.resize(v.log, n, x); }); }
  function days(n) { var o = [], t = today(); for (var i = 0; i < n; i++) { var d = R.day(S.log, R.shift(t, -i)); d.state = R.dayState(d.meals, S.set.usual); o.push(d); } return o; }
  function away() { var l = S.log.reduce(function (m, e) { return e.day > m ? e.day : m; }, ''); return l && daysSince(l) >= 7; }

  // ---- changes
  function setMeal(id, o, what) { return change(what, function (v, now) { press(ownOr(v, id), o, now); }); }
  function newId(p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  function addMeal(o) { var id = newId('m-'), bad = change('Made ' + o.name, function (v, now) { v.own.push(press({ id: id, who: 'cook' }, o, now)); }); return { bad: bad, id: id }; }
  function setPot(id, o) { var old = id && all().pots.filter(function (p) { return p.id === id; })[0]; id = id || newId('pot-'); var bad = change('Weighed the pot ' + o.en + (old ? ', was ' + old.parts.map(function (x) { return nameOf(x[0]) + ' ' + R.fmt(x[1]) + ' g'; }).join(', ') + ', ' + R.fmt(old.cooked) + ' g cooked' : ''), function (v, now) { v.pots[id] = press(v.pots[id] || {}, o, now); }); return { bad: bad, id: id }; }
  function nameOf(id) { try { return food(id).en; } catch (e) { return 'a food not in the list'; } }
  function wasFood(old, o) { var a = []; if (!old) return ''; if (old.en !== o.en) a.push(old.en); R.KEYS.forEach(function (k) { var x = old.per100[k], y = o.per100[k]; if ((x == null ? null : x) !== (y == null ? null : y)) a.push(R.NAMES[k] + ' ' + (x == null ? 'not set' : R.fmt(x))); }); if ((old.usual || 100) !== (o.usual || 100)) a.push('ordinary portion ' + (old.usual || 100) + ' g'); return a.length ? ', was ' + a.join(', ') : ''; }
  function setFood(id, o) { var old = id && S.foods[id]; id = id || newId('f-'); var bad = change('Food ' + o.en + wasFood(old, o), function (v, now) { v.foods[id] = press(v.foods[id] || {}, o, now); }); return { bad: bad, id: id }; }
  function setting(k, val, what) { return change(what, function (v, now) { var b = k === 'cm' || k === 'born' ? 'me' : 'set'; v[b][k] = val; v.up = v.up || {}; v.up[b + '|' + k] = now; }); }
  function weight(kg) { var w = weights().list.pop(); return change('Weight ' + R.fmt(kg) + ' kg' + (w ? ', was ' + R.fmt(w.kg) : ''), function (v, now) { var d = today(v); v.kg = v.kg.filter(function (x) { return x.date !== d; }).concat({ date: d, kg: kg, at: now }); v.okw[d] = kg; v.up = v.up || {}; v.up['okw|' + d] = now; }); }
  function weightRight(a) { return change('Weight of ' + a.date + ' is right', function (v) { v.okw[a.date] = a.kg; }); }
  function raise(by) { return change('Range raised by ' + by, function (v) { v.raises.push({ date: today(v), by: by }); }); }

  // ---- one file with everything, and back in
  // what the link has sent goes along as marks (never the link itself), so a phone that puts the copy back knows which sessions the computer has
  function fileText() { var o = { app: 'food-and-gym', v: 1, made: new Date().toISOString(), food: S, gym: null, days: null, ranges: ranges().r || null }; try { o.gym = JSON.parse(text(GYM)); } catch (e) {} try { var by = JSON.parse(text('ttc-gym-sync-v1')).sent, g = o.gym; Object.keys(by).forEach(function (d) { if (g.sessions[d] && !(g.sent || {})[d]) (g.sentAs = g.sentAs || {})[d] = by[d]; }); } catch (e) {} try { o.days = JSON.parse(text('gym-plan-mine-v1')); } catch (e) {} return JSON.stringify(o, null, 1); }
  function copied() { return change('', function (v) { v.copied = today(v); }); }
  function look(t) {   // what a file holds, before anything is changed
    var o; try { o = JSON.parse(String(t).replace(/^\uFEFF/, '')); } catch (e) { return { bad: 'This file cannot be read. Nothing was changed.' }; } if (!o || o.app !== 'food-and-gym' || !good(o.food)) return { bad: 'This is not a copy made by this app. Nothing was changed.' };
    var have = {}; gym().forEach(function (r) { have[r.date] = 1; }); var g = o.gym && o.gym.sessions && typeof o.gym.sessions === 'object' ? Object.keys(o.gym.sessions).filter(function (d) { return /^\d{4}-\d\d-\d\d$/.test(d) && !have[d]; }) : [], whole = g.filter(function (d) { return wholeSession(o.gym.sessions[d]); });
    return { o: o, made: o.made, presses: o.food.log.length, now: S.log.length, sessions: whole, damaged: g.length - whole.length, days: !!o.days && !text('gym-plan-mine-v1') };
  }
  // the gym app's own test of a session (engine.js, readKey): one damaged session put in would stop the gym app, so it is left out and he is told
  function wholeSession(x) { return !!x && typeof x === 'object' && !Array.isArray(x) && [x.exercises, x.cardio].every(function (l) { return l == null || Array.isArray(l); }) && (x.runs == null || typeof x.runs === 'object') && (x.exercises || []).concat(x.cardio || []).every(function (e) { return !!e && typeof e === 'object' && [e.sets, e.warmups].every(function (l) { return l == null || (Array.isArray(l) && l.every(function (z) { return !!z && typeof z === 'object'; })); }); }); }
  // ---- records put aside: before two records meet, the one here is kept whole; the last two
  function asideRaw() { var t = text(ASIDE), v; if (!t) return { list: [] }; try { v = JSON.parse(t); } catch (e) {} return v && v.v === 1 && Array.isArray(v.list) && v.list.every(function (a) { return a && a.at > 0 && typeof a.raw === 'string'; }) ? { list: v.list } : { list: [], bad: t }; }
  function opened(a) { try { var v = JSON.parse(a.raw); return good(v) ? v : null; } catch (e) { return null; } }
  function asides() { try { return asideRaw().list.map(function (a) { var v = opened(a); return v && { at: a.at, presses: v.log.length }; }).filter(Boolean).reverse(); } catch (e) { return []; } }
  function replaceWith(v) {   // aside first. On a full phone the oldest one aside gives way; when it still does not fit, all stays as it was
    var o = other(), before; if (o) return o; try { var was = text(KEY); before = text(ASIDE); } catch (e) { return FULL; }
    var r = asideRaw(), l = r.list, last = l.length ? l[l.length - 1].at : 0, t = JSON.stringify(v); if (was) l = l.filter(function (a) { return a.raw !== was; }).concat({ at: Math.max(Date.now(), last + 1), raw: was }).slice(-2);
    while (l.length > 1 && JSON.stringify(l).length > 1e6) l = l.slice(1);
    for (;;) {
      try { if (r.bad) localStorage.setItem(ASIDE + '-unreadable', r.bad); if (l.length) localStorage.setItem(ASIDE, JSON.stringify({ v: 1, list: l })); localStorage.setItem(KEY, t); break; } catch (e) {
        try { if (before) localStorage.setItem(ASIDE, before); else localStorage.removeItem(ASIDE); } catch (e2) {} if (l.length < 2) return FULL; l = l.slice(1); }
    } load(); made = null; return '';
  }
  // the record that was put aside, and over it everything he pressed since; what only a file had brought in goes
  function restore(at) {
    var l = asideRaw().list, i = l.map(function (a) { return a.at; }).indexOf(at), v = i >= 0 && opened(l[i]); if (!v) return 'This record cannot be read. Nothing was changed.'; var cur = read(KEY); if (!cur.ok) { load(); return said; }
    l.slice(i + 1).map(opened).filter(Boolean).concat(cur.v).forEach(function (o) { v = newest(v, o, at); }); if (cur.v.kept) v.kept = cur.v.kept; return replaceWith(v);
  }

  function putBack(l) {   // the copy and the record here become one, the newest press wins; gym sessions this phone does not have are added, none is replaced
    var cur = read(KEY), no; if (!cur.ok) { load(); return said; } try { no = newest(cur.v, l.o.food, -Infinity); } catch (e) { return 'This copy cannot be read. Nothing was changed.'; } no = replaceWith(no); if (no) return no;
    var raw, v, g = l.o.gym, days = !!l.o.days && !text('gym-plan-mine-v1'), more = []; try { raw = text(GYM); v = raw ? JSON.parse(raw) : { sessions: {}, sent: {} }; if (!v || !v.sessions || typeof v.sessions !== 'object' || Array.isArray(v.sessions)) throw new Error(); } catch (e) { return 'The food is back. The gym sessions on this phone cannot be read, so none was added.'; }
    // on a phone that has none of it yet: his days and his equipment too. What this phone has already is never replaced
    if (g && typeof g === 'object') more = Object.keys(g).filter(function (k) { return k !== 'sessions' && k !== 'sent' && k !== 'sentAs' && v[k] == null; }); if (g && more.indexOf('equipSet1812') < 0) more = more.filter(function (k) { return ['handle', 'dbMax', 'cableStep'].indexOf(k) < 0; });   // a number he cleared here stays cleared
    try { if (l.sessions.length || more.length) { l.sessions.forEach(function (d) { if (v.sessions[d]) return; v.sessions[d] = g.sessions[d]; ['sent', 'sentAs'].forEach(function (k) { if (g[k] && g[k][d]) (v[k] = v[k] || {})[d] = g[k][d]; }); }); more.forEach(function (k) { v[k] = g[k]; }); put(GYM, JSON.stringify(v)); } if (days) put('gym-plan-mine-v1', JSON.stringify(l.o.days)); } catch (e) { return FULL; } return '';
  }

  // ---- a spreadsheet changed on the computer: only the meals and foods in it are changed; what he ate stays. What each figure was is kept with it, for undoSheet
  function lookSheet(t) { return T.read(t, all(), S); }
  function takeSheet(r, skip) {   // skip: leave out what looked wrong
    var use = function (x) { return !(skip && x.asks.length); }, c = r.changed.filter(use), n = r.added.filter(use); if (!c.length && !n.length) return 'Nothing was changed.';
    return change('Spreadsheet: ' + c.concat(n).map(function (x) { return x.name; }).join(', ').slice(0, 300), function (v, now) {
      var u = { t: now, kind: r.kind, was: [], added: [] }, put = function (o, id, set) { var w = {}; Object.keys(set).forEach(function (k) { w[k] = [k in o, clone(o[k] === undefined ? null : o[k]), clone(set[k]), srcOf(o, k)]; }); u.was.push({ id: id, f: w }); press(o, set, now); Object.keys(set).forEach(function (k) { setSrc(o, k, now); }); return o; };
      if (r.kind === 'foods') { c.forEach(function (x) { put(v.foods[x.id] = v.foods[x.id] || {}, x.id, x.set); }); n.forEach(function (x) { var id = newId('f-'); v.foods[id] = press({}, x.set, now); u.added.push(id); }); }
      else { c.forEach(function (x) { put(ownOr(v, x.id), x.id, x.set); }); n.forEach(function (x) { var id = newId('m-'); v.own.push(press({ id: id, who: 'cook' }, x.set, now)); u.added.push(id); }); }
      v.sheets = (v.sheets || []).concat(u).slice(-5);
    });
  }
  function ownOr(v, id) { var m = v.own.filter(function (x) { return x.id === id; })[0]; return m || (v.meals[id] = v.meals[id] || {}); }
  // the last spreadsheet and nothing else: each figure it changed goes back unless he changed it again himself; a new meal he has eaten since is hidden, a new food that a meal uses stays
  function sheetLast() { return (S.sheets || [])[(S.sheets || []).length - 1] || null; }
  // what a spreadsheet changed is kept as { figure: [was there, what it was, what it became, the spreadsheet it was from, or 0] }.
  // A later spreadsheet that had noted this one's figure takes over what was there before this one, so that undoing it does not bring this one back
  function pass(v, u, w, k, now) { var x = w.f[k]; (v.sheets || []).forEach(function (u2) { if (u2.t <= u.t || u2.kind !== u.kind) return; u2.was.forEach(function (w2) { var y = w2.f[k]; if (w2.id !== w.id || !y || y[3] !== u.t) return; y[0] = x[0]; y[1] = clone(x[1]); y[3] = x[3]; u2.at = Math.max(u2.at || 0, now); }); }); }
  // the figures one spreadsheet put in go back to what they were, unless he pressed that figure again himself since
  function takeOut(v, u, now, left) {
    u.was.forEach(function (w) { Object.keys(w.f).forEach(function (k) { pass(v, u, w, k, now); }); var o = u.kind === 'foods' ? v.foods[w.id] : ownOr(v, w.id); if (!o) return;
      Object.keys(w.f).forEach(function (k) { var x = w.f[k]; if (srcOf(o, k) !== u.t) return left.push(o.en || o.name || (meal(w.id) || {}).name || w.id); if (x[0]) o[k] = clone(x[1]); else delete o[k]; o.up[k] = Math.max(now, o.up[k]); setSrc(o, k, x[3]); });
      if (u.kind !== 'foods' && v.meals[w.id] && !Object.keys(v.meals[w.id]).length) delete v.meals[w.id]; });
  }
  function undoSheet() {
    var u = sheetLast(), left = []; if (!u) return { bad: 'There is nothing to undo.', left: left }; var bad = change('Took back the spreadsheet of ' + T.dmy(R.dayOf(u.t, 0)), function (v, now) {
      var top = (v.sheets || [])[(v.sheets || []).length - 1]; if (!top || top.t !== u.t) return 'This was changed in another window. Look again.'; v.sheets.pop(); (v.gone = v.gone || {})['sheets|' + top.t] = now;
      takeOut(v, top, now, left);
      top.added.forEach(function (id) {
        if (top.kind === 'foods') { var used = function (m) { return (m.parts || []).some(function (x) { return x[0] === id; }); }; if (!v.foods[id]) return; if (v.own.some(used) || Object.keys(v.meals).some(function (k) { return used(v.meals[k]); }) || Object.keys(v.pots).some(function (k) { return used(v.pots[k]); }) || v.shop.extra.some(function (x) { return x.food === id; })) return left.push(v.foods[id].en); delete v.foods[id]; delete v.home[id]; return; }
        if (v.log.some(function (e) { return e.meal === id; })) { ownOr(v, id).hidden = true; return; } v.own = v.own.filter(function (m) { return m.id !== id; }); delete v.shop.picks[id];
      });
    }); return { bad: bad, left: left.filter(function (x, i) { return left.indexOf(x) === i; }) };
  }
  function sheets() { return { meals: T.mealsOut(all()), eaten: T.eatenOut(S), foods: T.foodsOut(S), gym: T.gymOut(gym()) }; }

  window.FD = { v: 25, init: function (foods, start) { FOODS = foods.foods; START = start; load(); }, load: function () { made = null; load(); }, S: function () { return S; }, said: function () { return said; }, R: R, change: change, today: today, all: all, meal: meal, food: food, foodList: foodList, mealList: mealList, mondays: mondays, height: height, weights: weights, ranges: ranges, daysSince: daysSince, lifts: lifts, soon: soon, training: training, trained: trained, at: at, next: next, eat: eat, takeBack: takeBack, size: size, days: days, away: away, setMeal: setMeal, addMeal: addMeal, setPot: setPot, setFood: setFood, setting: setting, weight: weight, weightRight: weightRight, raise: raise, fileText: fileText, copied: copied, look: look, putBack: putBack, lookSheet: lookSheet, takeSheet: takeSheet, asides: asides, restore: restore, sheetLast: sheetLast, undoSheet: undoSheet, sheets: sheets, small: small };
})();
