/* Food: how two food records become one, and what of a record still has to go to the computer (24/12/2026). No screen, no storage, no clock: what it needs is handed in.
   One copy of the rule, used on the phone (food-data.js: putting a copy back) and on the computer (lib/foodphone.js: the small copies the phone sends by itself, lib/food.js: a copy saved by hand). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.FoodJoin = factory(); })(this, function () {
  'use strict';
  var BLANK = { v: 1, log: [], meals: {}, own: [], pots: {}, foods: {}, me: {}, kg: [], raises: [], okw: {}, set: { start: 7, usual: 3, factor: 1.55 }, home: {}, shop: { picks: {}, extra: [], got: {} }, hist: [], copied: '' };
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  // ---- RULE, the food record: every entry carries the time of its last press, and the newest press wins. newest() is the one place where one record meets another:
  // putting a copy back, bringing back a record put aside, and through the same times a spreadsheet and each Undo. Nothing else replaces an entry.
  // 'up' holds those times: in a meal, a pot and a food one for each figure; in the record itself for his height, settings, what is at home and the shopping. 'gone' holds when something was taken out.
  // 'src' names the spreadsheet a figure came from, with the time of that figure: [spreadsheet, time]. After any other press the time differs, and then the figure is his own.
  var ENT = ['own', 'meals', 'pots', 'foods'];
  function srcOf(o, k) { var x = (o.src || {})[k]; return x && x[1] === (o.up || {})[k] ? x[0] : 0; }
  function setSrc(o, k, t) { o.src = Object.assign({}, o.src); if (t) o.src[k] = [t, o.up[k]]; else delete o.src[k]; if (!Object.keys(o.src).length) delete o.src; }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function ents(v, b) { if (b !== 'own') return v[b]; var o = {}; v.own.forEach(function (m) { o[m.id] = m; }); return o; }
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
  function newest(base, oth, since, starter) {   // starter: the pots that came with the app
   
    var a = flat(base), b = flat(oth), v = clone(base), pots = {}; starter.forEach(function (p) { pots[p.id] = 1; }); Object.keys(b).forEach(function (k) { if (b[k].t > since && (!a[k] || b[k].t > a[k].t)) a[k] = b[k]; });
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
    v.sheets = left.concat(gone); gone.forEach(function (u) { takeOut(v, u, v.gone['sheets|' + u.t], [], function () { return ''; }); }); v.sheets = left; return v;   // all of them are there while one is taken out, so two taken back one after the other are both taken back (before)
  }
  function ownOr(v, id) { var m = v.own.filter(function (x) { return x.id === id; })[0]; return m || (v.meals[id] = v.meals[id] || {}); }
  // what a spreadsheet changed is kept as { figure: [was there, what it was, what it became, the spreadsheet it was from, or 0] }.
  // A later spreadsheet that had noted this one's figure takes over what was there before this one, so that undoing it does not bring this one back
  function pass(v, u, w, k, now) { var x = w.f[k]; (v.sheets || []).forEach(function (u2) { if (u2.t <= u.t || u2.kind !== u.kind) return; u2.was.forEach(function (w2) { var y = w2.f[k]; if (w2.id !== w.id || !y || y[3] !== u.t) return; y[0] = x[0]; y[1] = clone(x[1]); y[3] = x[3]; u2.at = Math.max(u2.at || 0, now); }); }); }
  // the figures one spreadsheet put in go back to what they were, unless he pressed that figure again himself since
  function takeOut(v, u, now, left, nameOf) {
    u.was.forEach(function (w) { Object.keys(w.f).forEach(function (k) { pass(v, u, w, k, now); }); var o = u.kind === 'foods' ? v.foods[w.id] : ownOr(v, w.id); if (!o) return;
      Object.keys(w.f).forEach(function (k) { var x = w.f[k]; if (srcOf(o, k) !== u.t) return left.push(o.en || o.name || nameOf(w.id) || w.id); if (x[0]) o[k] = clone(x[1]); else delete o[k]; o.up[k] = Math.max(now, o.up[k]); setSrc(o, k, x[3]); });
      if (u.kind !== 'foods' && v.meals[w.id] && !Object.keys(v.meals[w.id]).length) delete v.meals[w.id]; });
  }

  // ---- what still has to go. A unit is the smallest thing that is sent: one press, one weight, one meal with all its figures. A small copy is a record of the same shape with only some units in it,
  // so the computer puts it in with newest(), and it does not matter whether one comes twice, late or in another order.
  // Not in it: the list of spreadsheets, which only the phone's Undo needs. What a spreadsheet changed, and what its Undo put back, are figures with their own times.
  function top(o, v) { return Object.keys(Object.assign({}, o, o.up)).reduce(function (m, k) { return k === 'up' || k === 'src' ? m : Math.max(m, fieldTime(o, k, v)); }, 0); }
  function units(v) {
    var up = v.up || {}, l = [], log = {}, add = function (k, t, b, id, x) { l.push({ k: k, t: t, b: b, id: id, x: x }); };
    v.log.forEach(function (e) { var k = eid(e), g = log[k] = log[k] || []; g.push(e); }); Object.keys(log).forEach(function (k) { add('log|' + k, log[k].reduce(function (m, e) { return Math.max(m, e.at || e.t); }, 0), 'log', k, log[k]); });
    v.kg.forEach(function (x) { add('kg|' + x.date, x.at || start(x.date, v), 'kg', '', [x]); }); v.raises.forEach(function (x) { add('raises|' + x.date + '|' + x.by + '|' + (x.at || ''), x.at || start(x.date, v), 'raises', '', [x]); }); v.hist.forEach(function (x) { add('hist|' + x.t + '|' + x.what, x.t, 'hist', '', [x]); });
    ['me', 'home', 'okw'].forEach(function (b) { Object.keys(v[b]).forEach(function (k) { add(b + '|' + k, up[b + '|' + k] || (b === 'okw' ? start(k, v) : 0), b, k, v[b][k]); }); }); if (up.shop || !same(v.shop, BLANK.shop)) add('shop', up.shop || 0, 'shop', '', v.shop);
    ENT.forEach(function (b) { var o = ents(v, b); Object.keys(o).forEach(function (id) { add(b + '|' + id, top(o[id], v), b, id, o[id]); }); }); Object.keys(v.gone || {}).forEach(function (k) { add('gone|' + k, v.gone[k], 'gone', k, v.gone[k]); });
    return l.sort(function (a, b) { return a.t - b.t || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0); });
  }
  function pick(v, us) {
    var o = clone(BLANK), up = v.up || {}; o.up = {}; o.gone = {}; o.set = clone(v.set); o.copied = v.copied; Object.keys(up).forEach(function (k) { if (/^set\|/.test(k)) o.up[k] = up[k]; });
    us.forEach(function (u) { var x = clone(u.x); if (/^(log|kg|raises|hist)$/.test(u.b)) o[u.b] = o[u.b].concat(x); else if (u.b === 'own') o.own.push(x); else if (u.b === 'shop') { o.shop = x; if (up.shop) o.up.shop = up.shop; } else { o[u.b][u.id] = x; if (/^(me|home|okw)$/.test(u.b) && up[u.k]) o.up[u.k] = up[u.k]; } }); return o;
  }
  // a short mark of the whole record. When it is the mark of the last time everything had gone, nothing is waiting, whatever the times of the presses say
  function mark(v) { var o = Object.assign({}, v), h = 5381, s, i; delete o.copied; delete o.kept; delete o.sheets; s = JSON.stringify(o); for (i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return s.length + ':' + h; }
  function bytes(s) { return unescape(encodeURIComponent(s)).length; }
  // the next small copy: the units after 'm' ([time, key] of the last one that went; null: from the first), oldest press first, as many as fit in 'limit' bytes. { food, m, left, big }; null when there is none.
  // One unit longer than 'most' cannot go: it is passed over and counted in big.
  function next(v, m, limit, most) {
    var us = units(v).filter(function (u) { return !m || u.t > m[0] || (u.t === m[0] && u.k > m[1]); }), got = [], n = bytes(JSON.stringify(pick(v, []))), big = 0, i, u, w; if (!us.length) return null;
    for (i = 0; i < us.length; i++) { u = us[i]; w = bytes(JSON.stringify(u.x)) + bytes(u.k) + 50; if (n + w > most && !got.length) { big++; continue; } if (got.length && n + w > limit) break; got.push(u); n += w; }
    u = us[i - 1]; return { food: pick(v, got), m: [u.t, u.k], left: us.length - i, big: big };
  }

  return { v: 26, BLANK: BLANK, ENT: ENT, clone: clone, same: same, ents: ents, eid: eid, srcOf: srcOf, setSrc: setSrc, ownOr: ownOr, takeOut: takeOut, newest: newest, units: units, pick: pick, mark: mark, bytes: bytes, next: next };
});
