/* Food: the spreadsheets out and back in, and the page for a dietitian (24/12/2026). No screen, no storage, no clock: what it needs is handed in. One copy, used on the phone and by the PC's Gym page.
   Out: meals (one line for each part), eaten (one line for each press) and my foods (figures for 100 g). They open in any spreadsheet, Arabic included.
   In: meals and my foods only. A meal with one line that cannot be read is left out whole, so no meal ever loses a part unseen. A meal that is not in the file stays as it is. What he ate never changes. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(require('./food-rules.js')); else root.FoodSheets = factory(root.FoodRules); })(this, function (R) {
  'use strict';
  var WHO = { cook: 'I cook', family: 'Family', order: 'Order' }, TASTE = { love: 'Love it', fine: 'Fine', no: 'Not again' };
  var MEALS = ['Meal', 'Who makes it', 'Taste', 'Food', 'State', 'Grams', 'Weighed', 'Meal code', 'Food code'], FOODS = ['Food', 'Ordinary portion, g'].concat(R.KEYS.map(head), ['Where in the shop', 'Code']);
  function head(k) { return cap(R.NAMES[k]) + ', ' + R.UNITS[k]; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function dmy(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : ''; }
  function hm(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function small(f) { var o = { g: R.round(f.g, 1), gap: {} }; R.KEYS.forEach(function (k) { o[k] = R.round(f[k], 2); }); Object.keys(f.gap || {}).forEach(function (k) { o.gap[k] = R.round(f.gap[k], 1); }); return o; }

  // ---- everything on the list: what came with the app, with his changes over it. S = what the phone keeps ('food-v1')
  function all(foods, start, S) {
    var pots = start.pots.map(function (p) { return Object.assign({}, p, S.pots[p.id] || {}); }), ids = start.pots.map(function (p) { return p.id; }); Object.keys(S.pots).forEach(function (id) { if (ids.indexOf(id) < 0) pots.push(Object.assign({ id: id }, S.pots[id])); });
    var b = R.book(foods, pots, S.foods), list = start.meals.concat(S.own).map(function (m0) { var m = Object.assign({ taste: 'fine' }, m0, S.meals[m0.id] || {}); try { m.fig = small(b.figures(m.parts)); m.fish = b.fish(m.parts); m.fried = b.fried(m.parts); } catch (e) { m.broken = String(e.message || e); m.fig = small(b.figures([])); } m.about = !m.weighed; return m; });
    return { book: b, pots: pots, meals: list, foods: Object.assign({}, foods, S.foods) };
  }

  // ---- out. The first character tells a spreadsheet that Arabic is inside. A word that starts like a sum gets a space, so no program takes it for one.
  function csv(rows) { return '\uFEFF' + rows.map(function (r) { return r.map(function (v) { v = v == null ? '' : typeof v === 'number' ? String(v) : String(v).replace(/^([=+\-@])/, ' $1'); return /[",;\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }).join('\r\n') + '\r\n'; }
  function food(b, id) { try { return b.get(id); } catch (e) { return { en: 'Not in the list any more', state: '' }; } }
  function mealsOut(a) { var rows = [MEALS]; a.meals.forEach(function (m) { m.parts.forEach(function (x) { var f = food(a.book, x[0]); rows.push([m.name, WHO[m.who] || '', TASTE[m.taste] || '', f.en, f.state || '', x[1], dmy(m.weighed), m.id, x[0]]); }); }); return csv(rows); }
  function eatenOut(S) { return csv([['Date', 'Time', 'Meal', 'Portion', 'Weighed or about'].concat(R.KEYS.map(head))].concat(S.log.slice().sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : a.t - b.t; }).map(function (e) { return [dmy(e.day), hm(e.t), e.name, e.x, e.about ? 'about' : 'weighed'].concat(R.KEYS.map(function (k) { return e.fig.gap && e.fig.gap[k] > 0.2 * e.fig.kcal ? 'not known' : R.round(e.fig[k] * e.x, 2); })); }))); }
  function foodsOut(S) { return csv([FOODS].concat(Object.keys(S.foods).map(function (id) { var f = S.foods[id]; return [f.en, f.usual || 100].concat(R.KEYS.map(function (k) { return f.per100[k] == null ? '' : f.per100[k]; }), [section(f.section), id]); }))); }
  // the gym sessions, one line for each set; no body numbers. list = sessions(...)
  function gymOut(list) {
    var rows = [['Date', 'Exercise', 'Set', 'kg', 'Reps', 'Seconds', 'Minutes', 'km', 'Heart rate', 'Could do more', 'Note']], c = function (v) { return v == null ? '' : v; };
    list.forEach(function (r) {
      var d = dmy(r.date), x = r.runs; if (x && !x.swap) (x.secs || []).forEach(function (s, i) { if (x.done || (x.ran || [])[i]) rows.push([d, 'Runs, ' + c(x.dist), i + 1, '', '', c(s), '', '', '', '', (x.shoes || [])[i] === 'shoes' ? '' : c((x.shoes || [])[i])]); }); else if (x && x.swap) rows.push([d, 'Easy bike in place of the runs', 1, '', '', '', '', '', '', '', '']);
      (r.exercises || []).forEach(function (e) { (e.sets || []).map(function (z, i) { return [z, z.n == null ? i : z.n, z.test ? 'test' : '']; }).concat((e.warmups || []).map(function (z, i) { return [z, z.n == null ? i : z.n, 'warm-up']; })).sort(function (a, b) { return a[1] - b[1]; }).forEach(function (q, i) { var z = q[0]; rows.push([d, e.name, i + 1, c(z.kg), c(z.reps), c(z.sec), '', '', '', c(z.left), q[2]]); }); });
      (r.cardio || []).forEach(function (e) { rows.push([d, e.name || 'Ride', 1, '', '', '', c(e.min), c(e.km), c(e.hr), '', e.test ? 'test' : '']); });
    }); return csv(rows);
  }
  function section(id) { return (R.SECTIONS.filter(function (s) { return s[0] === id; })[0] || R.SECTIONS[0])[1]; }

  // ---- in. The lines of a file, whatever its program put between the cells (comma, semicolon or tab)
  function lines(t) {
    t = String(t).replace(/^\uFEFF/, ''); var first = t.split(/\r?\n/)[0], sep = [',', ';', '\t'].map(function (s) { return [s, first.split(s).length]; }).sort(function (a, b) { return b[1] - a[1]; })[0][0], out = [], row = [], cell = '', q = false, no = 1, at = 1;
    var end = function () { row.push(cell.trim()); cell = ''; }, close = function () { end(); if (row.some(Boolean)) out.push({ no: at, c: row }); row = []; at = no + 1; };
    for (var i = 0; i < t.length; i++) { var ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else { if (ch === '\n') no++; cell += ch; } } else if (ch === '"' && !cell.trim()) { q = true; cell = ''; } else if (ch === sep) end(); else if (ch === '\n') { close(); no++; at = no; } else if (ch !== '\r') cell += ch; }
    if (cell || row.length) close(); return out;
  }
  function kind(t) { var l = lines(String(t).slice(0, 4000))[0], h = l ? l.c.map(low) : []; return h.indexOf('meal code') >= 0 || (h.indexOf('meal') >= 0 && h.indexOf('grams') >= 0) ? h.indexOf('portion') >= 0 ? 'eaten' : 'meals' : h.indexOf(low(FOODS[2])) >= 0 && h.indexOf('food') >= 0 ? 'foods' : h.indexOf('portion') >= 0 && h.indexOf('meal') >= 0 ? 'eaten' : ''; }
  function low(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function key(o, v) { return Object.keys(o).filter(function (k) { return low(o[k]) === low(v); })[0] || ''; }
  // a = all(...) of now. Gives { kind, changed: [{ id, name, set, was, asks }], added: [same, no id], bad: [{ no, why }], left: [names left out whole] } and changes nothing.
  function read(t, a, S) {
    var k = kind(t), l = lines(t), h = l.length ? l[0].c.map(low) : [], col = function (r, n) { var i = h.indexOf(low(n)); return i < 0 ? '' : r.c[i] || ''; }, res = { kind: k, changed: [], added: [], bad: [], left: [] }; if (k !== 'meals' && k !== 'foods') return res; l = l.slice(1); return k === 'meals' ? readMeals(l, col, a, res) : readFoods(l, col, S, res);
  }
  function readMeals(l, col, a, res) {
    var byName = {}, groups = [], at = {}; Object.keys(a.foods).concat(a.pots.map(function (p) { return p.id; })).forEach(function (id) { var f = a.book.get(id), n = low(f.en); (byName[n] = byName[n] || []).push(id); });
    l.forEach(function (r) {
      var id = col(r, 'Meal code'), name = col(r, 'Meal'), g = R.num(col(r, 'Grams')), code = col(r, 'Food code'), food = col(r, 'Food'), k = id || 'new:' + low(name), old = a.meals.filter(function (m) { return m.id === id; })[0]; if (!at[k]) { at[k] = { id: old ? id : '', old: old, name: name, who: '', taste: '', parts: [], ok: true }; groups.push(at[k]); } var m = at[k], bad = function (w) { m.ok = false; res.bad.push({ no: r.no, why: w }); };
      if (id && !old) return bad('no meal has this code'); if (!name) return bad('the meal has no name'); if (low(name) !== low(m.name)) return bad('two names for one meal'); m.who = m.who || key(WHO, col(r, 'Who makes it')); m.taste = m.taste || key(TASTE, col(r, 'Taste')); if (!(g > 0)) return bad('the grams cannot be read');
      var same = code && known(a.book, code) && (!food || low(a.book.get(code).en) === low(food)) && (!col(r, 'State') || low(a.book.get(code).state) === low(col(r, 'State'))); if (!same) { var hit = byName[low(food)] || [], st = hit.filter(function (x) { return low(a.book.get(x).state) === low(col(r, 'State')); }); if (hit.length > 1 || (same === false && col(r, 'State') && hit.length)) hit = st; if (hit.length !== 1) return bad(byName[low(food)] ? food + ' is in the list as: ' + byName[low(food)].map(function (x) { return a.book.get(x).state; }).join(' or ') : 'this food is not in the list'); code = hit[0]; }   // the word he sees wins over the code beside it
      m.parts.push([code, g]);
    });
    groups.forEach(function (m) {
      var o = m.old, name = m.name.slice(0, 40); if (!m.ok) { res.left.push(m.name || 'A meal with no name'); return; } if (!o && a.meals.some(function (x) { return low(x.name) === low(name); })) { res.bad.push({ no: 0, why: 'there is a meal called ' + name + ' already; give this one its meal code or another name' }); res.left.push(name); return; }
      var set = {}, was = {}; if (!o || o.name !== name) set.name = name; if (!o || JSON.stringify(o.parts) !== JSON.stringify(m.parts)) set.parts = m.parts; if (m.who && (!o || o.who !== m.who)) set.who = m.who; if (m.taste && (o ? o.taste : 'fine') !== m.taste) set.taste = m.taste; if (!Object.keys(set).length) return;
      if (o) o.parts.forEach(function (x) { was[x[0]] = x[1]; }); var asks = set.parts ? R.mealChecks(m.parts, a.book, was, o && !o.broken ? o.fig : null).map(function (c) { return c.kind === 'again' || c.kind === 'plate' ? name + ': ' + (c.kind === 'plate' ? 'more than one plate holds' : c.ask.replace(/ Which one is right\?$/, '')) : name + ': ' + c.ask; }) : [];
      (o ? res.changed : res.added).push({ id: o ? o.id : '', name: name, set: set, was: o ? { name: o.name, parts: o.parts, who: o.who, taste: o.taste } : null, asks: asks });
    }); return res;
  }
  function known(b, id) { try { return !!b.get(id); } catch (e) { return false; } }
  function readFoods(l, col, S, res) {
    var seen = {}; l.forEach(function (r) {
      var id = col(r, 'Code'), en = col(r, 'Food').slice(0, 40), old = S.foods[id], h = {}, bad = function (w) { res.bad.push({ no: r.no, why: w }); res.left.push(en || 'A food with no name'); }, wrong = ''; if (id && !old) return bad('no food of yours has this code'); if (!en) return bad('the food has no name'); if (seen[id || low(en)]) return bad('this food is in the file twice'); seen[id || low(en)] = 1;
      if (!id && Object.keys(S.foods).some(function (x) { return low(S.foods[x].en) === low(en); })) return bad('you have a food called ' + en + ' already; give this line its code'); R.KEYS.forEach(function (k) { var v = col(r, head(k)), n = v === '' ? null : R.num(v); if (v !== '' && n === null) wrong = R.NAMES[k]; h[k] = n; }); if (wrong) return bad(wrong + ' cannot be read');
      var c = R.foodCheck(h); if (c && c.must) return bad(c.ask); var u = R.num(col(r, 'Ordinary portion, g')) || (old && old.usual) || 100, sec = R.SECTIONS.filter(function (s) { return low(s[1]) === low(col(r, 'Where in the shop')); })[0], set = { en: en, usual: u, section: sec ? sec[0] : old ? old.section : 'dry', state: old ? old.state : 'as bought', per100: h };
      if (old && old.en === en && (old.usual || 100) === u && old.section === set.section && R.KEYS.every(function (k) { return (old.per100[k] == null ? null : old.per100[k]) === h[k]; })) return; (old ? res.changed : res.added).push({ id: id, name: en, set: set, was: old || null, asks: c ? [en + ': ' + c.why] : [] });
    }); return res;
  }
  function said(r) { var a = []; if (r.changed.length) a.push(r.changed.length + (r.kind === 'meals' ? r.changed.length === 1 ? ' meal' : ' meals' : r.changed.length === 1 ? ' food' : ' foods') + ' changed'); if (r.added.length) a.push(r.added.length + ' new'); r.bad.slice(0, 3).forEach(function (b) { a.push((b.no ? 'line ' + b.no + ' can’t be read: ' : '') + b.why); }); if (r.bad.length > 3) a.push(r.bad.length - 3 + ' more lines can’t be read'); return a.length ? cap(a.join(', ')) + '.' : 'Nothing in this file is different.'; }

  // the gym app's sessions as a list, oldest first; the Monday numbers in them with the weights typed in Food over them; the days with work in them
  function sessions(v) { var s = v && v.sessions; return s && typeof s === 'object' && !Array.isArray(s) ? Object.keys(s).filter(function (d) { return /^\d{4}-\d\d-\d\d$/.test(d) && s[d] && typeof s[d] === 'object'; }).sort().map(function (d) { return Object.assign({}, s[d], { date: d }); }) : []; }
  function mondays(list, kg) { var o = {}; list.forEach(function (r) { var b = r.body; if (!b || typeof b !== 'object') return; var w = +b.waist > 0 ? +b.waist : 0, k = +b.kg > 0 ? +b.kg : 0; if (w || k) o[r.date] = { date: r.date, waist: w, kg: k }; }); kg.forEach(function (x) { o[x.date] = Object.assign({ date: x.date, waist: 0 }, o[x.date], { kg: x.kg }); }); return Object.keys(o).sort().map(function (d) { return o[d]; }); }
  function trained(list) { return list.filter(function (r) { return [r.exercises, r.cardio].some(function (l) { return Array.isArray(l) && l.length > 0; }); }).map(function (r) { return r.date; }); }
  // is this a whole food record? Read before anything is made of it
  function good(v) { return !!v && v.v === 1 && Array.isArray(v.log) && v.log.every(function (e) { return e && typeof e.t === 'number' && /^\d{4}-\d\d-\d\d$/.test(e.day) && e.fig && typeof e.fig.p === 'number' && e.x > 0; }) && ['meals', 'pots', 'foods', 'me', 'okw', 'set', 'home', 'shop'].every(function (k) { return v[k] && typeof v[k] === 'object' && !Array.isArray(v[k]); }) && ['own', 'kg', 'raises', 'hist'].every(function (k) { return Array.isArray(v[k]); }) && !!v.shop.picks && Array.isArray(v.shop.extra) && (v.sheets == null || Array.isArray(v.sheets)); }

  // ---- the page for a dietitian: sums only. o = { S, from, to, ranges, mondays, trained: [dates] }
  var MIN = ['ca', 'fe', 'mg', 'k', 'zn', 'ph'], VIT = ['vc', 'fol', 'b12', 'va', 'vd'];
  function report(o) {
    var S = o.S, n = 0, full = [], partly = 0, none = 0, sum = R.portion({}, 0), d = o.from, byMeal = {}, about = 0, inside = S.log.filter(function (e) { return e.day >= o.from && e.day <= o.to; });
    for (; d <= o.to && n < 3700; d = R.shift(d, 1), n++) { var x = R.day(S.log, d), st = R.dayState(x.meals, S.set.usual); if (st === 'full') { full.push(d); R.KEYS.forEach(function (k) { sum[k] += x.fig[k]; if (x.fig.gap[k]) sum.gap[k] = (sum.gap[k] || 0) + x.fig.gap[k]; }); } else if (x.meals) partly++; else none++; }
    var rows = ['kcal', 'p', 'c', 'f', 'fib'].concat(MIN, VIT).map(function (k) { var r = o.ranges && o.ranges[k], day = r ? R.fmt(r[0]) + ' to ' + R.fmt(r[1]) : R.DAILY[k] ? R.fmt(R.DAILY[k]) : '', no = (sum.gap[k] || 0) > 0.2 * sum.kcal, a = full.length && !no ? sum[k] / full.length : null; return { key: k, name: cap(R.NAMES[k]), unit: R.UNITS[k], average: a, daily: day, unknown: no && full.length > 0 }; });
    inside.forEach(function (e) { var m = byMeal[e.meal] = byMeal[e.meal] || { name: e.name, times: 0, g: 0, about: false }; m.name = e.name; m.times += 1; m.g += (e.fig.g || 0) * e.x; m.about = e.about; if (e.about) about++; });
    return { from: o.from, to: o.to, days: n, full: full.length, partly: partly, none: none, rows: rows, meals: Object.keys(byMeal).map(function (k) { return byMeal[k]; }).sort(function (a, b) { return b.times - a.times || (a.name < b.name ? -1 : 1); }).slice(0, 10).map(function (m) { return { name: m.name, times: m.times, grams: R.round(m.g / m.times), about: m.about }; }), body: (o.mondays || []).filter(function (x) { return x.date >= o.from && x.date <= o.to; }), trained: (o.trained || []).filter(function (x) { return x >= o.from && x <= o.to; }), about: inside.length ? Math.round(about / inside.length * 100) : 0, presses: inside.length };
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function page(r, name) {
    var t = function (h, rows) { return '<table class="tbl"><thead><tr>' + h.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (x) { return '<tr>' + x.map(function (y) { return '<td>' + esc(y) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; };
    return '<h1>Food record</h1><p>' + (name ? esc(name) + '. ' : '') + dmy(r.from) + ' to ' + dmy(r.to) + '.</p><p>' + r.full + ' of ' + r.days + ' days fully recorded, ' + r.partly + ' partly, ' + r.none + ' not at all. The averages below use the full days only.</p>' +
      '<h2>An average full day</h2>' + (r.full ? t(['', 'Average', 'Daily figure used'], r.rows.map(function (x) { return [x.name, x.unknown ? 'not known' : R.fmt(R.round(x.average, x.average < 10 ? 1 : 0)) + ' ' + x.unit, x.daily ? x.daily + ' ' + x.unit : 'none used']; })) : '<p>No day in this time was fully recorded, so there is no average.</p>') +
      '<h2>Meals eaten most</h2>' + (r.meals.length ? t(['Meal', 'Times', 'Weight each time', ''], r.meals.map(function (m) { return [m.name, m.times, R.fmt(m.grams) + ' g', m.about ? 'about' : 'weighed']; })) : '<p>None recorded.</p>') +
      '<h2>Weight and waist</h2>' + (r.body.length ? t(['Date', 'Weight', 'Waist'], r.body.map(function (b) { return [dmy(b.date), b.kg > 0 ? R.fmt(b.kg) + ' kg' : '', b.waist > 0 ? R.fmt(b.waist) + ' cm' : '']; })) : '<p>None recorded.</p>') + '<h2>Training</h2><p>' + (r.trained.length ? r.trained.length + ' days: ' + r.trained.map(function (d) { return dmy(d).slice(0, 5); }).join(', ') : 'No training day recorded.') + '</p>' +
      '<p class="small">Figures: USDA FoodData Central. Daily figures for fibre, minerals and vitamins: EFSA 2017, men of 25 or more. ' + (r.presses ? r.about + '% of the meals are “about”, not weighed. ' : '') + 'Added salt is not counted. Vitamin D comes mostly from the sun.</p>';
  }
  return { v: 21, hm: hm, all: all, small: small, mealsOut: mealsOut, eatenOut: eatenOut, foodsOut: foodsOut, gymOut: gymOut, lines: lines, kind: kind, read: read, said: said, report: report, page: page, dmy: dmy, sessions: sessions, mondays: mondays, trained: trained, good: good };
});
