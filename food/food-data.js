/* Food: what is kept on this phone, and what the pages ask of it (24/12/2026). No screen code. The sums are in food-rules.js.
   'food-v1' holds everything of his: presses, meals he changed or made, pots, foods, settings, the shopping. The rules of the gym app: opening never writes; every write reads again first; missing is empty.
   Damaged: the copy from the day before opens by itself, the damaged text is put aside, and the page says so. A press carries a copy of the figures of that moment, so weighing a meal again never changes the past.
   His weight, waist and lifts are read from the gym app's own sessions and never written. */
(function () {
  'use strict';
  var R = window.FoodRules, T = window.FoodSheets, small = T.small, KEY = 'food-v1', PREV = 'food-v1-day-before', GYM = 'ttc-gym-session-v1', FOODS = null, START = null, said = '';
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
    try { var t = text(KEY), day = today(v); if (t && v.kept !== day) { localStorage.setItem(PREV, t); v.kept = day; } localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { return FULL; } S = v; made = null; return '';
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
  function training(d) { var D = window.GD, x = D && D.dayAt(new Date(d + 'T12:00:00').getDay()); return x && D ? x.start : ''; }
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
  function setMeal(id, o, what) { return change(what, function (v) { var i = v.own.map(function (m) { return m.id; }).indexOf(id); if (i >= 0) Object.assign(v.own[i], clone(o)); else v.meals[id] = Object.assign({}, v.meals[id], clone(o)); }); }
  function newId(p) { return p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  function addMeal(o) { var id = newId('m-'), bad = change('Made ' + o.name, function (v) { v.own.push(Object.assign({ id: id, who: 'cook' }, clone(o))); }); return { bad: bad, id: id }; }
  function setPot(id, o) { id = id || newId('pot-'); var bad = change('Weighed the pot ' + o.en, function (v) { v.pots[id] = Object.assign({}, v.pots[id], clone(o)); }); return { bad: bad, id: id }; }
  function setFood(id, o) { id = id || newId('f-'); var bad = change('Food ' + o.en, function (v) { v.foods[id] = Object.assign({}, v.foods[id], clone(o)); }); return { bad: bad, id: id }; }
  function setting(k, val, what) { return change(what, function (v) { if (k === 'cm' || k === 'born') v.me[k] = val; else v.set[k] = val; }); }
  function weight(kg) { return change('Weight ' + R.fmt(kg) + ' kg', function (v) { var d = today(v); v.kg = v.kg.filter(function (x) { return x.date !== d; }).concat({ date: d, kg: kg }); v.okw[d] = kg; }); }
  function weightRight(a) { return change('Weight of ' + a.date + ' is right', function (v) { v.okw[a.date] = a.kg; }); }
  function raise(by) { return change('Range raised by ' + by, function (v) { v.raises.push({ date: today(v), by: by }); }); }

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
  function putBack(l) {   // the food record is replaced (what was here is kept aside); gym sessions this phone does not have are added, none is replaced
    try { var was = text(KEY); if (was) localStorage.setItem(KEY + '-before-put-back', was); localStorage.setItem(KEY, JSON.stringify(l.o.food)); } catch (e) { return FULL; } load(); made = null;
    var raw, v, g = l.o.gym, days = !!l.o.days && !text('gym-plan-mine-v1'), more = []; try { raw = text(GYM); v = raw ? JSON.parse(raw) : { sessions: {}, sent: {} }; if (!v || !v.sessions || typeof v.sessions !== 'object' || Array.isArray(v.sessions)) throw new Error(); } catch (e) { return 'The food is back. The gym sessions on this phone cannot be read, so none was added.'; }
    // on a phone that has none of it yet: his days and his equipment too. What this phone has already is never replaced
    if (g && typeof g === 'object') more = Object.keys(g).filter(function (k) { return k !== 'sessions' && k !== 'sent' && v[k] == null; }); if (g && more.indexOf('equipSet1812') < 0) more = more.filter(function (k) { return ['handle', 'dbMax', 'cableStep'].indexOf(k) < 0; });   // a number he cleared here stays cleared
    try { if (l.sessions.length || more.length) { l.sessions.forEach(function (d) { if (!v.sessions[d]) v.sessions[d] = g.sessions[d]; }); more.forEach(function (k) { v[k] = g[k]; }); localStorage.setItem(GYM, JSON.stringify(v)); } if (days) localStorage.setItem('gym-plan-mine-v1', JSON.stringify(l.o.days)); } catch (e) { return FULL; } return '';
  }

  // ---- a spreadsheet changed on the computer: only the meals and foods in it are changed; what he ate stays. Everything as it was is put aside first
  function lookSheet(t) { return T.read(t, all(), S); }
  function takeSheet(r, skip) {   // skip: leave out what looked wrong
    var use = function (x) { return !(skip && x.asks.length); }, c = r.changed.filter(use), n = r.added.filter(use); if (!c.length && !n.length) return 'Nothing was changed.'; try { var was = text(KEY); if (was) localStorage.setItem(KEY + '-before-put-back', was); } catch (e) { return FULL; }
    return change('Spreadsheet: ' + c.concat(n).map(function (x) { return x.name; }).join(', ').slice(0, 300), function (v) {
      if (r.kind === 'foods') return void c.concat(n).forEach(function (x) { var id = x.id || newId('f-'); v.foods[id] = Object.assign({}, v.foods[id], clone(x.set)); });
      c.forEach(function (x) { var i = v.own.map(function (m) { return m.id; }).indexOf(x.id); if (i >= 0) Object.assign(v.own[i], clone(x.set)); else v.meals[x.id] = Object.assign({}, v.meals[x.id], clone(x.set)); });
      n.forEach(function (x) { v.own.push(Object.assign({ id: newId('m-'), who: 'cook' }, clone(x.set))); });
    });
  }
  function before() { var a = read(KEY + '-before-put-back'); return a.ok && !a.none ? { o: { food: a.v }, presses: a.v.log.length, now: S.log.length, sessions: [] } : null; }
  function sheets() { return { meals: T.mealsOut(all()), eaten: T.eatenOut(S), foods: T.foodsOut(S) }; }

  window.FD = { v: 21, init: function (foods, start) { FOODS = foods.foods; START = start; load(); }, load: function () { made = null; load(); }, S: function () { return S; }, said: function () { return said; }, R: R, change: change, today: today, all: all, meal: meal, food: food, foodList: foodList, mealList: mealList, mondays: mondays, height: height, weights: weights, ranges: ranges, daysSince: daysSince, lifts: lifts, soon: soon, training: training, trained: trained, at: at, next: next, eat: eat, takeBack: takeBack, size: size, days: days, away: away, setMeal: setMeal, addMeal: addMeal, setPot: setPot, setFood: setFood, setting: setting, weight: weight, weightRight: weightRight, raise: raise, fileText: fileText, copied: copied, look: look, putBack: putBack, lookSheet: lookSheet, takeSheet: takeSheet, before: before, sheets: sheets, small: small };
})();
