/* Food: every sum and every check of the Food page (design of 23/12/2026, section 6). No screen code, no storage, no clock of its own: what it needs is handed in.
   One copy, used by the page on the phone and by the tests on the PC. Every example of section 6 is in food-examples.js; "Check the figures" runs them on the phone.
   A set of figures is { g, p, kcal, c, f, fib, ca, fe, mg, k, zn, ph, vc, fol, b12, va, vd, gap }: grams, protein, energy, carbs, fat, fibre, then the minerals and vitamins.
   gap says how much of the energy came from foods with no figure for that nutrient, so that "not known" is never counted as nothing. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.FoodRules = factory();
})(this, function () {
  'use strict';
  var KEYS = ['p', 'kcal', 'c', 'f', 'fib', 'ca', 'fe', 'mg', 'k', 'zn', 'ph', 'vc', 'fol', 'b12', 'va', 'vd'];
  var NAMES = { p: 'protein', kcal: 'energy', c: 'carbs', f: 'fat', fib: 'fibre', ca: 'calcium', fe: 'iron', mg: 'magnesium', k: 'potassium', zn: 'zinc', ph: 'phosphorus', vc: 'vitamin C', fol: 'folate', b12: 'vitamin B12', va: 'vitamin A', vd: 'vitamin D' };
  var UNITS = { p: 'g', kcal: 'kcal', c: 'g', f: 'g', fib: 'g', ca: 'mg', fe: 'mg', mg: 'mg', k: 'mg', zn: 'mg', ph: 'mg', vc: 'mg', fol: 'µg', b12: 'µg', va: 'µg', vd: 'µg' };
  // Men of 25 or more, EFSA summary report 2017, tables 2, 5 and 9. Zinc: 9.4 is for a mixed diet; much bread and beans can need up to 16.3 (hand in your own daily figures to change any). Vitamin D is left out: it comes mostly from the sun and the table covers it poorly.
  var DAILY = { fib: 25, ca: 950, fe: 11, mg: 350, k: 3500, zn: 9.4, ph: 550, vc: 110, fol: 330, b12: 4, va: 750 };
  var MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, EPS = 1e-9;

  function near(v, step) { return Math.round(v / step + EPS) * step; }
  function up(v, step) { return Math.ceil(v / step - EPS) * step; }
  function round(v, n) { var t = Math.pow(10, n || 0); return Math.round(v * t + EPS) / t; }
  function fmt(v) { var s = String(round(v, 1)).split('.'); s[0] = s[0].replace(/\B(?=(\d{3})+$)/g, ','); return s.join('.'); }
  // what he types: 200, 1,500, 1.5, 1,5 and the Arabic digits of an Arabic keyboard. Anything else gives null, never a guess.
  function num(s) {
    s = String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; }).replace(/٫/g, '.').replace(/[٬\s]/g, '');
    if (/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, ''); else s = s.replace(',', '.');
    return /^(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : null;
  }

  // ---- figures
  function zero() { var o = { g: 0, gap: {} }; KEYS.forEach(function (k) { o[k] = 0; }); return o; }
  function per100(f) { if (!Array.isArray(f.per100)) return f.per100; var o = {}; KEYS.forEach(function (k, i) { o[k] = f.per100[i]; }); return o; }
  function addTo(sum, fig, x) {
    KEYS.forEach(function (k) { var none = fig[k] == null, gap = none ? fig.kcal : (fig.gap && fig.gap[k]) || 0; if (!none) sum[k] += fig[k] * x; if (gap) sum.gap[k] = (sum.gap[k] || 0) + gap * x; });
    sum.g += (fig.g || 0) * x; return sum;
  }
  function portion(fig, x) { return addTo(zero(), fig, x); }                                                   // 6.3
  function lacks(f) { return ['p', 'kcal', 'c', 'f'].filter(function (k) { return !(typeof f[k] === 'number' && f[k] >= 0 && isFinite(f[k])); }); }
  // the food list, his own foods and his pots, asked by name. A name that is not there stops the sum out loud.
  function book(foods, pots, mine) {
    var all = Object.assign({}, foods, mine), byPot = {}, made = {}; (pots || []).forEach(function (p) { byPot[p.id] = p; });
    function get(id) { if (!all[id] && !byPot[id]) throw new Error('No food called "' + id + '" in the list'); return all[id] || byPot[id]; }
    function hundred(id, inside) {
      var f = get(id), h; if (!f.parts) { h = per100(f); if (lacks(h).length) throw new Error('"' + f.en + '" has no figure for ' + lacks(h).map(function (k) { return NAMES[k]; }).join(', ')); return h; } if (made[id]) return made[id]; inside = inside || [];
      if (inside.indexOf(id) >= 0) throw new Error('The pot "' + f.en + '" is made of itself');
      return (made[id] = potPer100(sum(f.parts, inside.concat(id)), f.cooked));
    }
    function sum(parts, inside) { return parts.reduce(function (s, x) { var h = hundred(x[0], inside), y = addTo(s, h, x[1] / 100); y.g += x[1] - (h.g || 0) * x[1] / 100; return y; }, zero()); }
    return { get: get, isPot: function (id) { return !!get(id).parts; }, per100: function (id) { return hundred(id); }, figures: function (parts) { return sum(parts); },
      fish: function (parts) { var r = ''; parts.forEach(function (x) { var f = get(x[0]); if (x[1] >= 70 && f.fish && r !== 'oily') r = f.oily ? 'oily' : 'fish'; }); return r; },   // 70 g is half a usual portion of fish
      fried: function (parts) { return parts.some(function (x) { return x[1] >= 50 && !!get(x[0]).fried; }); } };
  }
  // 6.2 A pot: all that went in, over what it weighs cooked (the full pot less the empty one)
  function potPer100(raw, cooked) { if (!(cooked > 0)) throw new Error('A pot needs its cooked weight'); var r = portion(raw, 100 / cooked); r.g = 100; return r; }
  function fullName(f) { return f.state === 'as bought' || !f.state || /grilled|roasted|boiled|fried|baked|stewed|frozen/i.test(f.en) ? f.en : f.en + ', ' + f.state; }

  // ---- 6.1 ranges. me = { kg, cm, years, factor }. was = the ranges he had: no edge ever goes down by itself. raise = 100 when he has just pressed "Raise the range by 100": it is added to what he had.
  function ageOn(born, on) { var y = +on.slice(0, 4) - +born.slice(0, 4); return on.slice(5) < born.slice(5) ? y - 1 : y; }
  function ranges(me, was, raise) {
    var rest = 10 * me.kg + 6.25 * me.cm - 5 * me.years + 5, need = rest * (me.factor || 1.55), add = raise || 0, floor = up(need * 0.85, 50);
    var keep = function (a, b, i) { return was ? Math.max(was[b][i], a) : a; };
    var r = { rest: rest, need: need, floor: floor, gap: need * 0.15,
      p: [keep(near(me.kg * 1.4, 5), 'p', 0), keep(near(me.kg * 2, 5), 'p', 1)],
      kcal: [keep(Math.max(near(need * 0.9, 50), floor), 'kcal', 0) + add, keep(near(need * 1.05, 50), 'kcal', 1) + add] };
    r.aim = (r.p[0] + r.p[1]) / 2; r.middle = (r.kcal[0] + r.kcal[1]) / 2;
    r.f = [keep(near(r.middle * 0.2 / 9, 5), 'f', 0), keep(near(r.middle * 0.35 / 9, 5), 'f', 1)];
    r.c = [keep(near(r.middle * 0.45 / 4, 5), 'c', 0), keep(near(r.middle * 0.6 / 4, 5), 'c', 1)];
    return r;
  }

  // ---- the day, 07:00 to 07:00 by the phone's own clock, and what he pressed
  function pad(n) { return ('0' + n).slice(-2); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayOf(t, start) { var d = new Date(t); if (start == null) start = 7; return ymd(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getHours() < start ? 1 : 0), 12)); }
  function shift(day, n) { return ymd(new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10) + n, 12)); }
  function daysApart(a, b) { return Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / DAY); }
  // A press keeps the time, the day it counts for, the meal, the portion and a copy of the figures then. Weighing the meal again never changes it.
  function press(log, meal, t, opt) {
    opt = opt || {}; var fig = JSON.parse(JSON.stringify(meal.fig)), n = log.reduce(function (m, e) { return Math.max(m, e.n || 0); }, 0) + 1;
    return log.concat({ n: n, t: t, day: dayOf(t, opt.start), meal: meal.id, name: meal.name, x: opt.x || 1, fish: meal.fish || '', about: !!meal.about, fig: fig });
  }
  function undo(log, n) { return log.filter(function (e) { return e.n !== n; }); }
  function resize(log, n, x) { return log.map(function (e) { return e.n === n ? Object.assign({}, e, { x: x }) : e; }); }
  function day(log, d) { var on = log.filter(function (e) { return e.day === d; }); return { day: d, meals: on.length, fig: on.reduce(function (s, e) { return addTo(s, e.fig, e.x); }, zero()) }; }
  function dayState(meals, usual) { return meals === 0 ? 'not recorded' : meals < (usual || 3) ? 'partly recorded' : 'full'; }                    // 6.4

  // ---- 6.6 short this week: the average of the full days among the seven before today. Needs 3. Today is still being eaten, so it is not in it.
  function week(log, today, opt) {
    opt = opt || {}; var daily = opt.daily || DAILY, full = [], sum = zero(), rows = [], unknown = [], i, d;
    for (i = 7; i >= 1; i--) { d = day(log, shift(today, -i)); if (dayState(d.meals, opt.usual) === 'full') { full.push(d); addTo(sum, d.fig, 1); } }
    var fish = log.filter(function (e) { return e.fish && e.day <= today && e.day > shift(today, -7); }), res = { full: full.length, enough: full.length >= 3, rows: rows, short: [], unknown: unknown, fish: fish.length, oily: fish.filter(function (e) { return e.fish === 'oily'; }).length };
    if (!res.enough) return res;
    Object.keys(daily).forEach(function (k) {
      if ((sum.gap[k] || 0) > 0.2 * sum.kcal) { unknown.push(k); return; }                                     // over a fifth of the energy came from foods with no figure for it
      var a = sum[k] / full.length; rows.push({ key: k, average: a, daily: daily[k], part: a / daily[k] });
    });
    rows.sort(function (a, b) { return a.part - b.part; });
    res.short = rows.filter(function (r) { return r.part < 0.8 - EPS; }).slice(0, 3).map(function (r) { return r.key; });
    return res;
  }

  // ---- 6.5 eat next. at = { eaten: figures, pressed, usual, aim, middle, short: [keys], daily, now, last: { meal: time }, training: true from 12:00 to 15:00 on a training day }
  function trainingSoon(t, days) { var d = new Date(t); return (days || []).indexOf(d.getDay()) >= 0 && d.getHours() >= 12 && d.getHours() < 15; }
  function lastEaten(log) { var o = {}; log.forEach(function (e) { if (!(o[e.meal] > e.t)) o[e.meal] = e.t; }); return o; }
  function points(m, at) {
    var left = Math.max(1, (at.usual || 3) - at.pressed), ps = (at.aim - at.eaten.p) / left, es = Math.max(300, at.middle - at.eaten.kcal) / left, short = at.short || [], daily = at.daily || DAILY, was = (at.last || {})[m.id];
    var r = { protein: 40 * (ps <= 0 ? 1 : Math.min(1, m.fig.p / ps)), energy: 25 * Math.max(0, 1 - Math.abs(m.fig.kcal - es) / es),
      short: short.length ? 20 * short.reduce(function (s, k) { return s + Math.min(1, m.fig[k] / (0.3 * daily[k])); }, 0) / short.length : 0,
      taste: m.taste === 'love' ? 15 : 8, repeat: was != null && at.now - was < 20 * HOUR ? -30 : 0, training: at.training && m.fig.p >= 20 && !m.fried ? 5 : 0 };
    r.total = r.protein + r.energy + r.short + r.taste + r.repeat + r.training; return r;
  }
  function eatNext(meals, at, n) {
    var last = at.last || {}, ago = function (id) { return last[id] == null ? -Infinity : last[id]; };
    return meals.filter(function (m) { return m.taste !== 'no' && !m.hidden; }).map(function (m) { return { meal: m, points: points(m, at) }; })
      .sort(function (a, b) { var d = b.points.total - a.points.total; if (Math.abs(d) > 1e-6) return d; a = ago(a.meal.id); b = ago(b.meal.id); return a === b ? 0 : a < b ? -1 : 1; }).slice(0, n || 3);
  }

  // ---- 6.7 am I changing? mondays = [{ date, waist, kg }], lifts = [{ now, then }] as best-set figures. The app never lowers the range.
  var LINES = { working: 'Working. Change nothing.', fast: 'Losing too fast. Eat more.', stronger: 'Stronger, waist steady. Give it four more weeks.', gaining: 'Waist is up. Stay inside your range.', none: 'No clear change yet.' };
  function best(kg, reps) { return kg * (1 + reps / 30); }
  function liftsWay(lifts) {                                                                                     // 2% is less than one more rep, so one rep on every lift shows
    var l = (lifts || []).filter(function (x) { return x.now > 0 && x.then > 0; }); if (!l.length) return '';
    var a = l.reduce(function (s, x) { return s + x.now / x.then - 1; }, 0) / l.length; return a > 0.02 ? 'up' : a < -0.02 ? 'down' : 'same';
  }
  function twoAndTwo(mondays, key) {                                                                             // the last two, and for each the one nearest to four weeks before it (three to six weeks, so a missed Monday does no harm)
    var m = mondays.filter(function (x) { return x[key] > 0; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }), now = m.slice(-2); if (m.length < 4 || daysApart(now[0].date, now[1].date) > 21) return null;
    var rest = m.slice(0, -2), then = []; now.forEach(function (x) {
      var want = shift(x.date, -28), hit = rest.filter(function (y) { return then.indexOf(y) < 0 && y.date <= shift(x.date, -21) && y.date >= shift(x.date, -42); }).sort(function (a, b) { return Math.abs(daysApart(a.date, want)) - Math.abs(daysApart(b.date, want)); })[0]; if (hit) then.push(hit); });
    if (then.length < 2) return null;
    var av = function (l) { return (l[0][key] + l[1][key]) / 2; };
    return { now: av(now), then: av(then), by: av(now) - av(then), weeks: (daysApart(then[0].date, now[0].date) + daysApart(then[1].date, now[1].date)) / 14 };
  }
  function changing(mondays, lifts) {
    var w = twoAndTwo(mondays, 'waist'), k = twoAndTwo(mondays, 'kg'), l = liftsWay(lifts), pace = k ? k.by / k.then * 100 / k.weeks : null, out = function (id) { return { id: id, line: LINES[id], raise: id === 'fast' ? 100 : 0, waist: w ? w.by : null, pace: pace, lifts: l }; };
    if (k && (pace < -0.5 - EPS || (l === 'down' && k.by <= -0.1 + EPS))) return out('fast');                    // read first
    if (!w || !k) return out('none');
    if (w.by <= -1 + EPS && pace <= 0.25 + EPS && l !== 'down') return out('working');
    if (Math.abs(w.by) < 1 - EPS && Math.abs(pace) <= 0.25 + EPS && l === 'up') return out('stronger');
    if (w.by >= 1 - EPS && pace > 0.25 + EPS) return out('gaining');
    return out('none');
  }

  // ---- 6.8 eat by: two days in the fridge, one day with rice
  function eatBy(t, rice) { var d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + (rice ? 1 : 2), d.getHours(), d.getMinutes()).getTime(); }

  // ---- 6.9 shopping. picks = [{ parts, times }], extras = [{ food, grams }] ("Running out"), home = { food: true or false } where he changed "always at home"
  var SECTIONS = [['meat', 'Meat and fish'], ['veg', 'Vegetables and fruit'], ['dairy', 'Dairy and eggs'], ['dry', 'Bread and dry'], ['frozen', 'Frozen']];
  function arabic(s) { return String(s).replace(/\d/g, function (d) { return String.fromCharCode(0x660 + +d); }).replace('.', '٫'); }
  function amount(f, g) {
    if (!(g > 0)) return ['', '']; if (f.each) { var n = Math.max(1, Math.ceil(g / f.each - 0.05)); return [String(n), arabic(n)]; }
    if (up(g, 10) >= 1000) { var kg = round(up(g, 100) / 1000, 1); return [kg + ' kg', arabic(kg) + ' كجم']; } return [up(g, 10) + ' g', arabic(up(g, 10)) + ' جم'];
  }
  function shop(picks, b, extras, home) {
    var need = {}, pots = {}, forced = {}, add = function (id, g) { need[id] = (need[id] || 0) + g; };
    function part(id, g) { var f = b.get(id); if (f.parts) pots[id] = (pots[id] || 0) + g; else if (f.buy) add(f.buy[0], g * f.buy[1]); else add(id, g); }
    picks.forEach(function (p) { p.parts.forEach(function (x) { part(x[0], x[1] * (p.times || 1)); }); });
    for (var id, guard = 0; (id = Object.keys(pots)[0]) && guard < 99; guard++) { var pot = b.get(id), n = pots[id] / pot.cooked; delete pots[id]; if (pot.whole) n = Math.ceil(n - EPS); pot.parts.forEach(function (x) { part(x[0], x[1] * n); }); }
    (extras || []).forEach(function (x) { forced[x.food] = true; add(x.food, x.grams || 0); });
    var rows = Object.keys(need).filter(function (id) { var h = home && home[id] != null ? home[id] : !!b.get(id).home; return forced[id] || !h; }).map(function (id) { var f = b.get(id), a = amount(f, need[id]); return { food: id, section: f.section, grams: need[id], line: (f.en + ' ' + a[0]).trim(), ar: ((f.ar || '') + ' ' + a[1]).trim() }; });
    return SECTIONS.map(function (s) { return { id: s[0], title: s[1], rows: rows.filter(function (r) { return r.section === s[0]; }) }; }).filter(function (s) { return s.rows.length; });
  }
  function shopText(list) { return list.map(function (s) { return s.title + '\n' + s.rows.map(function (r) { return r.line + (r.ar ? ' - ' + r.ar : ''); }).join('\n'); }).join('\n\n'); }

  // ---- 6.10 can this be true? Each gives null, or what to ask. It asks; it never blocks. Only a food with no protein, energy, carbs or fat (must: true) cannot be kept, because nothing can be added up from it.
  function partCheck(name, g, usual) { return g >= 5 * usual - EPS || g <= usual / 5 + EPS ? { kind: 'part', ask: name + ' ' + fmt(g) + ' g? You usually have ' + fmt(usual) + '.', buttons: [fmt(usual), 'Yes, ' + fmt(g)] } : null; }
  function foodCheck(f) {
    var none = lacks(f); if (none.length) return { kind: 'missing', must: true, ask: 'Type the ' + none.map(function (k) { return NAMES[k]; }).join(', ') + ' from the label. Put 0 if it says none.', why: 'no figure for ' + none.join(', ') };
    var sum = 4 * f.p + 9 * f.f + 4 * f.c + 7 * (f.alcohol || 0), off = Math.abs(f.kcal - sum), ask = 'These don\'t add up. Check the label';
    if (f.p + f.f + f.c > 102) return { kind: 'heavy', ask: ask, why: 'protein, fat and carbs come to ' + fmt(f.p + f.f + f.c) + ' g in 100 g' };
    if (f.kcal > 902) return { kind: 'energy', ask: ask, why: 'nothing has more than 902 kcal in 100 g' };
    var of = Math.max(f.kcal, sum); return off > 25 && off > 0.25 * of ? { kind: 'sum', ask: ask, why: fmt(sum) + ' kcal by the sum, ' + fmt(f.kcal) + ' written', by: off / of } : null;
  }
  function potCheck(rawGrams, cooked) {
    if (cooked > rawGrams + EPS) return { kind: 'pot', ask: 'The food weighs more than what went in. Did you take off the empty pot? If you added water, add the water as a part.' };
    return cooked < 0.4 * rawGrams - EPS ? { kind: 'pot', ask: 'Most of the food has gone. Check the weight of the full pot and of the empty pot.' } : null;
  }
  // In a pot the amounts are for many plates, so each part is held against the others: how many ordinary portions of it are in there. A main part ten times too
  // heavy already shows in potCheck (the cooked pot is then far too light); this finds the rest. Oil is used more freely, so it gets more room. Small pots (a sauce) are left alone.
  function potParts(parts, b) {
    var l = parts.filter(function (x) { return b.get(x[0]).usual >= 5 && x[0] !== 'water'; }).map(function (x) { return { id: x[0], g: x[1], n: x[1] / b.get(x[0]).usual }; });
    if (l.length < 3 || l.reduce(function (s, x) { return s + x.g; }, 0) < 500) return [];
    return l.map(function (x) {
      var o = l.filter(function (y) { return y !== x; }).map(function (y) { return y.n; }).sort(function (a, c) { return a - c; }), mid = o[Math.floor(o.length / 2)], f = b.get(x.id), u = near(mid * f.usual, 5);
      return x.n >= (f.home ? 9 : 5) * mid - EPS ? { kind: 'pot part', food: x.id, ask: f.en + ' ' + fmt(x.g) + ' g? For this pot about ' + fmt(u) + ' g is usual.', buttons: [fmt(u), 'Yes, ' + fmt(x.g)] } : null;
    }).filter(Boolean);
  }
  // Everything that is asked when a pot is saved. old = the pot as it was last time: each part is held against its last weight, a new part against the others,
  // and the whole against its energy last time. Salt and spices have no weight in the figures, so nothing is asked about them.
  function potChecks(parts, cooked, b, old) {
    var was = {}, out = [], raw = b.figures(parts), one = potCheck(raw.g, cooked); if (one) out.push(one); ((old && old.parts) || []).forEach(function (x) { was[x[0]] = x[1]; });
    parts.forEach(function (x) { var c = was[x[0]] && partCheck(b.get(x[0]).en, x[1], was[x[0]]); if (c) { c.food = x[0]; out.push(c); } });
    out = out.concat(potParts(parts, b).filter(function (x) { return !was[x.food]; }));
    if (old && !out.length) { var a = potPer100(b.figures(old.parts), old.cooked).kcal, z = potPer100(raw, cooked).kcal; if (z > 1.5 * a || z < a / 1.5) out.push({ kind: 'again', ask: 'Last time ' + fmt(round(a)) + ' kcal in 100 g, now ' + fmt(round(z)) + '. Which one is right?', buttons: ['Last time', 'Now'] }); }
    return out;
  }
  function plateCheck(fig) { return fig.g > 1500 || fig.kcal > 2000 || fig.p > 120 ? { kind: 'plate', ask: 'Is this one plate or the whole tray?' } : null; }
  function againCheck(old, now) { var odd = ['g', 'kcal'].some(function (k) { return now[k] > 2 * old[k] + EPS || now[k] < old[k] / 2 - EPS; }); return odd ? { kind: 'again', ask: 'Last time ' + fmt(old.g) + ' g and ' + fmt(round(old.kcal)) + ' kcal, now ' + fmt(now.g) + ' g and ' + fmt(round(now.kcal)) + ' kcal. Which one is right?', buttons: ['Last time', 'Now'] } : null; }
  function twiceCheck(log, mealId, t) { return log.some(function (e) { return e.meal === mealId && Math.abs(t - e.t) < 20 * MIN; }) ? { kind: 'twice', ask: 'Twice?', buttons: ['Undo'] } : null; }
  var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function dayCheck(d, kcal) { return kcal > 6000 ? { kind: 'day', day: d, ask: 'Something is doubled on ' + WEEKDAYS[new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10), 12).getDay()] } : null; }
  function weightCheck(kg, last) { return last > 0 && Math.abs(kg - last) > 3 + EPS ? { kind: 'weight', ask: 'Check the number' } : null; }
  // everything that is asked when a meal is saved. usual = { food: grams he had last time }, else the ordinary portion of the food.
  function mealChecks(parts, b, usual, old) {
    var out = []; parts.forEach(function (x) { var f = b.get(x[0]), u = (usual || {})[x[0]] || f.usual, c = u && partCheck(f.en, x[1], u); if (c) { c.food = x[0]; out.push(c); } });
    var fig = b.figures(parts), p = plateCheck(fig), a = old && againCheck(old, fig); if (p) out.push(p); if (a) out.push(a); return out;
  }

  return { KEYS: KEYS, NAMES: NAMES, UNITS: UNITS, DAILY: DAILY, LINES: LINES, SECTIONS: SECTIONS, round: round, fmt: fmt, num: num, per100: per100, portion: portion, book: book, potPer100: potPer100, fullName: fullName, ageOn: ageOn, ranges: ranges, dayOf: dayOf, shift: shift, press: press, undo: undo, resize: resize, day: day, dayState: dayState, week: week,
    trainingSoon: trainingSoon, lastEaten: lastEaten, points: points, eatNext: eatNext, best: best, liftsWay: liftsWay, changing: changing, eatBy: eatBy, shop: shop, shopText: shopText, partCheck: partCheck, foodCheck: foodCheck, potCheck: potCheck, potParts: potParts, potChecks: potChecks, plateCheck: plateCheck, againCheck: againCheck, twiceCheck: twiceCheck, dayCheck: dayCheck, weightCheck: weightCheck, mealChecks: mealChecks };
});
