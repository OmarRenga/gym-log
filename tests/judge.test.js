// The judge (24/12/2026): random people, 20 weeks each, on a made-up phone. It keeps its own list of what was pressed and lifted and never asks the app what is right.
// Run: node tests/judge.test.js [--runs 40] [--from 1] [--at <folder of another version>] [--show <run>]
// A weight above the rule   P the old weight after a break   B a press on food gone   C the version of a day changed   D a half-done weighing gone
// Y a second tap in the same place did something (every press in Food is tapped twice, the second time 0.25 to 0.45 s later on whatever may stand there)
// E a full phone dropped a press, or more than two records put aside   T a tick not in the saved session   G a change of his days gone   W a window he did not touch last wrote
'use strict';
require('os').setPriority(require('os').constants.priority.PRIORITY_LOW);   // its long runs always go behind other people's work
const fs = require('fs'), path = require('path'), vm = require('vm'), J = JSON.stringify, arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const ROOT = path.resolve(arg('at', path.join(__dirname, '..'))), RUNS = +arg('runs', 40), FROM = +arg('from', 1), SHOW = +arg('show', 0);
const SRC = (fs.existsSync(path.join(ROOT, 'doublepress.js')) ? ['doublepress.js'] : []).concat(['gym-plan.js', 'gym-fill.js', 'exercises.js', 'days.js', 'engine.js', 'food/food-rules.js', 'food/food-sheets.js']).concat(fs.existsSync(path.join(ROOT, 'food/food-join.js')) ? ['food/food-join.js'] : []).concat(['food/food-data.js', 'food/food.js']).map((f) => new vm.Script(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f }));
const FOODS = JSON.parse(fs.readFileSync(path.join(ROOT, 'food/foods.json'), 'utf8')), MEALS = JSON.parse(fs.readFileSync(path.join(ROOT, 'food/meals.json'), 'utf8'));
const GYM = 'ttc-gym-session-v1', MIN = 60000, DAY = 864e5, WD = [1, 2, 3, 4, 5, 6, 0], ymd = (t) => { const d = new Date(t), p = (n) => ('0' + n).slice(-2); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }, noon = (d) => new Date(d + 'T12:00:00').getTime(), floor5 = (v) => Math.floor(v / 5 + 1e-9) * 5;

// ---- the judge's own table of lifts: every form of a lift, one step of it, and how it starts after a break (the ruling of 24/12/2026 and 13.5 of the programme)
const LIFT = { squat: 'squat', 'x-back-squat': 'squat', bench: 'bench', benchblock: 'bench', 'x-bench-press': 'bench', rdl: 'rdl', 'x-romanian-deadlift': 'rdl', hipthrust: 'hip', 'x-hip-thrust': 'hip', incline: 'incline', 'x-db-incline': 'incline', pulldown: 'pulldown', pulldownblock: 'pulldown', 'x-lat-pulldown': 'pulldown', pullup: 'pullup', 'x-pull-up': 'pullup',
  split: 'split', 'x-split-squat': 'split', goblet: 'goblet', 'x-goblet-split': 'goblet', carry: 'carry', 'x-suitcase-carry': 'carry', 'sw-squat': 'gobletbox', 'x-goblet-bench': 'gobletbox', 'sw-rdl': 'pullthrough', 'x-pull-through': 'pullthrough', 'x-deadlift': 'deadlift', 'x-db-curl-seat': 'curl', 'x-pushdown': 'pushdown', 'x-db-chest-row': 'row' };
const STEP = { pullup: 6, carry: 6, pulldown: 2.5, pullthrough: 2.5, pushdown: 2.5 }, BACK = { squat: 'bar', bench: 'bar', rdl: 'bar', hip: 'bar', deadlift: 'bar', incline: 'db', curl: 'db', row: 'db', pulldown: 'cable', pullthrough: 'cable', pushdown: 'cable' };
const lifted = (k) => LIFT[k] || k, step = (l) => STEP[l] || 5;

// ---- a phone: one storage, one clock, any number of windows. The page of Food runs on a stand-in for the screen
const thenable = (v) => ({ then(f) { const r = f(v); return r && r.then ? r : thenable(r); }, catch() { return this; } });
function el() { return { innerHTML: '', textContent: '', hidden: true, value: '', dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, addEventListener() {}, appendChild() {}, remove() {}, focus() {}, contains: () => false, querySelector: () => el(), querySelectorAll: () => [] }; }
function phone(now, store) {
  const p = { store: store || {}, now, limit: 0 };
  const size = () => J(p.store).length, ls = { getItem: (k) => (k in p.store ? p.store[k] : null), setItem: (k, v) => { v = String(v); if (p.limit && size() - String(p.store[k] || '').length + v.length > p.limit) { p.lack = size() - String(p.store[k] || '').length + v.length - (k === 'food-v1-asides' ? 0 : String(p.store['food-v1-asides'] || '').length) > p.limit; throw new Error('full'); } p.store[k] = v; }, removeItem: (k) => { delete p.store[k]; } };
  const D = Date, F = function (...a) { return a.length ? new D(...a) : new D(p.now); }; F.prototype = D.prototype; F.now = () => p.now; F.parse = D.parse; F.UTC = D.UTC;
  p.open = () => {
    const by = {}, on = {}, first = {}, doc = { visibilityState: 'visible', activeElement: null, getElementById: (id) => (id === 'other' ? by.other || null : (by[id] = by[id] || el())), querySelector: () => null, querySelectorAll: () => [], createElement: () => el(), contains: () => false, addEventListener: (t, f, cap) => { (on[t] = on[t] || []).push([f, !!cap]); } }; doc.body = el(); doc.body.appendChild = (e) => { if (e.id === 'other') by.other = e; }; doc.documentElement = el();
    const ss = {}, w = { localStorage: ls, sessionStorage: { getItem: (k) => ss[k] || null, setItem: (k, v) => { ss[k] = String(v); }, removeItem: (k) => { delete ss[k]; } }, Date: F, document: doc, console, navigator: {}, location: { search: '', hash: '', reload() {} }, scrollY: 0, scrollTo() {}, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, requestAnimationFrame: () => 0, performance: { timeOrigin: 0, now: () => 0 }, addEventListener: (t, f) => { (first[t] = first[t] || []).push(f); }, atob: (s) => Buffer.from(s, 'base64').toString('binary') };
    w.window = w; w.fetch = (u) => thenable({ ok: true, json: () => thenable(JSON.parse(J(/foods/.test(u) ? FOODS : MEALS))) }); w.Promise = { all: (l) => { const o = []; l.forEach((x) => x.then((v) => { o.push(v); })); return thenable(o); } }; w.FoodHalf = () => { throw new Error('Food did not open'); };
    const c = vm.createContext(w); SRC.forEach((s) => s.runInContext(c)); w.FX.start();
    const fire = (t, target, more) => { let stop = false; const ev = Object.assign({ target, detail: 0, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { stop = true; }, cancelable: true }, more); if (more) (first[t] || []).forEach((f) => { if (!stop) f(ev); }); [true, false].forEach((cap) => (on[t] || []).forEach(([f, k]) => { if (k === cap && !stop) f(ev); })); };
    const win = { G: w.GE, D: w.GD, F: w.FD, X: w.FX, rule: !!w.GD.win, mine: () => !w.GD.win || w.GD.win.mine(), press: (d) => { const but = (e) => { const b = { dataset: e, tagName: 'BUTTON', id: '', className: '', closest: (q) => (/other/.test(q) ? null : b) }; return b; }, t = p.taps = (p.taps || 0) + 1000, x = 20 + t % 300, y = 100 + t % 500; fire('click', but(d), { detail: 1, clientX: x, clientY: y, timeStamp: t });
      if (!p.second) return; const two = p.second(d, win); if (!two) return; const was = J(p.store) + J(w.FX.st); fire('click', but(two.on), { detail: 1, clientX: x + 5, clientY: y - 6, timeStamp: t + two.gap }); if (J(p.store) + J(w.FX.st) !== was) p.harm(d, two.on); }, type: (f, v) => fire('input', { dataset: { f }, value: v, closest: () => null }), back: () => { fire('visibilitychange', { closest: () => null }); } }; return win;
  };
  return p;
}

function run(seed) {
  let s0 = (seed * 2654435761) >>> 0; const rnd = () => { s0 = (s0 + 0x6D2B79F5) | 0; let q = Math.imul(s0 ^ (s0 >>> 15), 1 | s0); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }, R = (n) => Math.floor(rnd() * n), pick = (l) => l[R(l.length)], yes = (p) => rnd() < p;
  const START = noon('2026-12-28') - 4 * 3600e3, p = phone(START, { [GYM]: J({ handle: 5, dbMax: 50, cableStep: 2.5, dbStep: 5, equipSet1812: 1, sent: {}, sessions: {} }) }), fails = [], said = {}, log = []; let doing = '', wins = [p.open()], cur = 0;
  // the second tap has dice of its own, so the runs stay the same as before it came
  let s1 = (seed * 40503 + 7) >>> 0; const R2 = (n) => { s1 = (Math.imul(s1, 1664525) + 1013904223) >>> 0; return Math.floor(s1 / 4294967296 * n); };
  p.second = (d, w) => { const l = (w.F.S().log || []), all = [d, { eat: 'ful-salad' }, { go: 'settings' }, { go: 'eat' }, { new: 'pot' }, { who: 'zz' }, l.length ? { undo: String(l[l.length - 1].n) } : { eat: 'koshari' }, { dropok: '1' }], on = all[d.key ? 1 + R2(all.length - 1) : R2(all.length)]; return { on, gap: 250 + R2(201) }; };
  p.harm = (d, on) => fail('Y', J(on), 'pressed ' + J(d) + ', and the second tap on ' + J(on) + ' in the same place did something');
  const W = () => wins[cur], today = () => ymd(p.now), fail = (kind, key, text) => { if (said[kind + key]) return; said[kind + key] = 1; fails.push({ kind, run: seed, day: today(), doing, text }); if (SHOW) console.log('   !! ' + kind + ' ' + text); }, note = (t) => { doing = t; if (SHOW) log.push(t), console.log(today() + ' ' + new Date(p.now).toTimeString().slice(0, 5) + ' ' + t); };
  // ---- what is true: his ticks, the weights he typed, the version he chose, his days, his food
  const T = { sets: {}, typed: {}, took: {}, plan: {}, chose: {}, days: null, hist: [], food: {}, foreign: {}, undone: {}, brought: {}, draft: null, files: [], raises: 0 }, day0 = () => ({ 1: 0, 3: 0, 4: 0, 5: 0 });
  const saved = () => JSON.parse(p.store[GYM]).sessions, food = () => (p.store['food-v1'] ? JSON.parse(p.store['food-v1']) : null), trained = () => Object.keys(T.sets).filter((d) => T.sets[d].length).sort();

  // ---- rule 1, from his own list
  function times(l, date, plain) { const ds = trained().filter((d) => d < date); for (let i = ds.length - 1; i >= 0; i--) { const z = T.sets[ds[i]].filter((e) => e.lift === l && !e.count && !e.only && !(plain && e.test)), top = Math.max(0, ...z.map((e) => e.kg)); if (top > 0 || (z.length && l === 'pullup')) return { date: ds[i], top, own: z.some((e) => e.own), imp: (z.find((e) => e.imp) || {}).imp || '' }; } return null; }
  function pause(from, date) { let prev = from, most = 0; trained().filter((d) => d > from && d < date).concat(date < today() ? date : today()).forEach((d) => { if (d > prev) { most = Math.max(most, Math.round((noon(d) - noon(prev)) / DAY)); prev = d; } }); return most >= 14; }
  function limit(l, date, test) {   // { most, away }: no number filled in may be above it
    const a = times(l, date); if (!a) return null; const one = a.top + step(l); if (pause(a.date, date)) { const o = times(l, date, true) || a, how = /^(split|goblet)$/.test(l) ? (o.own ? (l === 'split' ? 'db' : '') : o.imp === 'db' ? 'db' : '') : BACK[l] || ''; return { away: true, most: Math.min(one, how === 'bar' ? Math.min(o.top, Math.max(20, floor5(o.top * 0.9))) : how === 'db' ? Math.max(o.top - 5, Math.min(o.top, 10)) : how === 'cable' ? Math.max(o.top - 2.5, Math.min(o.top, 2.5)) : o.top) }; }
    if (test) { const ds = trained().filter((d) => d < date); for (let i = ds.length - 1; i >= 0; i--) { const t = T.sets[ds[i]].filter((e) => e.lift === l && e.test && e.kg > 0 && !e.count); if (t.length) { const k = Math.max(...t.map((e) => e.kg)); return { most: a.top >= Math.max(20, floor5(k * 0.8)) ? Math.max(one, k + 5) : one }; } } } return { most: one };
  }
  function weights(ss) {
    ss.steps.forEach((x) => { if (x.kind !== 'lift' || !x.hasKg || x.testOnly) return; const l = lifted(x.key), at = ss.date + l, his = T.typed[at] || [], now = (T.sets[ss.date] || []).filter((e) => e.lift === l && e.test).map((e) => e.kg).concat(his).map((k) => Math.max(20, floor5(k * 0.8))), last = times(l, ss.date);
      x.sets.forEach((z) => { const kg = +z.kg || 0; if (z.done || !kg || his.includes(kg) || now.includes(kg) || kg <= (T.took[at] || 0) || (T.plan[l] || []).some((q) => q.kg === kg && last && q.day >= last.date)) return; const m = limit(l, ss.date, z.test); if (m && kg > m.most + 1e-9) fail(m.away ? 'P' : 'A', ss.date + l, x.name + ' on ' + ss.date + ' (' + ss.kept + ') is filled in with ' + kg + ' kg; last time ' + last.top + ' kg on ' + last.date + ', so at most ' + m.most); }); });
  }

  // ---- after every press: is all of it there?
  function check() {
    const S = saved(), d = today();
    Object.keys(T.sets).forEach((k) => {
      const r = S[k], t = T.sets[k]; if (!t.length) { if (r && ((r.exercises || []).length || (r.cardio || []).length || (r.runs && (r.runs.done || r.runs.ran)))) fail('T', k, 'a tick he took back on ' + k + ' is still in the saved session'); return; } if (!r) return fail('T', k, 'the session of ' + k + ' is not saved, ' + t.length + ' ticks');
      const sets = []; (r.exercises || []).forEach((e) => (e.sets || []).forEach((z) => sets.push([lifted(e.key), +z.kg || 0, +(z.reps != null ? z.reps : z.sec) || 0].join(' ')))); const want = t.filter((e) => !e.count).map((e) => [e.lift, e.kg, e.v].join(' ')), left = sets.slice(), miss = want.filter((x) => { const i = left.indexOf(x); if (i < 0) return true; left.splice(i, 1); return false; }); if (miss.length || left.length) fail('T', k, 'the saved session of ' + k + ' lacks ' + J(miss) + (left.length ? ' and has more: ' + J(left) : ''));
      const n = (c) => t.filter((e) => e.count === c).length, runs = r.runs ? (r.runs.ran ? r.runs.ran.filter(Boolean).length : r.runs.done ? r.runs.runs : 0) : 0, bikes = (r.cardio || []).filter((c) => c.after === 'runs').length + (r.runs && r.runs.swap ? 1 : 0), rides = (r.cardio || []).filter((c) => c.after !== 'runs').length;
      if (n('run') !== runs) fail('T', k + 'run', n('run') + ' runs ticked on ' + k + ', ' + runs + ' saved'); if (n('bike') > bikes) fail('T', k + 'bike', 'the easy bike in place of the runs is ticked on ' + k + ' and not saved'); if (n('ride') !== rides) fail('T', k + 'ride', n('ride') + ' rides ticked on ' + k + ', ' + rides + ' saved');
    });
    const w = W(); w.G.st.date = d; const ss = w.G.get(d); if (ss && ss.steps.length) { const v = T.chose[d] || 'full'; if (ss.kept !== v) { fail('C', d, 'he chose "' + v + '" for ' + d + ' and it shows "' + ss.kept + '"'); T.chose[d] = ss.kept; } weights(ss); }
    if (T.days) { const is = plan(); if (J(is) !== J(T.days)) { fail('G', d, 'his days are ' + J(is) + ', they should be ' + J(T.days)); T.days = is; T.hist = []; } }
    const f = food(); if (f) meals(f); const a = p.store['food-v1-asides']; if (a && JSON.parse(a).list.length > 2) fail('E', 'two', JSON.parse(a).list.length + ' records are put aside');
    if (T.draft) { const q = w.X.st.draft; if (!q || q.name !== T.draft.name || J(q.parts) !== J(T.draft.parts)) { fail('D', T.draft.name, 'the half-done weighing "' + T.draft.name + '" is gone or changed: ' + J(q && [q.name, q.parts])); T.draft = null; w.X.st.draft = null; } }
  }
  const stored = () => { const v = p.store['gym-plan-mine-v1']; return v ? J(JSON.parse(v).days) : ''; };
  const plan = () => { const D = W().D, o = {}; D.dows().forEach((d) => { o[d] = D.items(d).map((it) => (it.p ? it.p + (it.sets ? '*' + it.sets : '') : it.x + '@' + (it.kg || '') + '*' + it.sets)); }); return o; };
  function meals(f) {
    const at = (k) => { const a = k.split('|'), o = a[0] === 'own' ? f.own.find((m) => m.name === a[1]) : a[0] === 'kg' ? f.kg.find((x) => x.date === a[1]) : (f[a[0]] || {})[a[1]]; return a[0] === 'own' ? o && o.parts : a[0] === 'kg' ? o && o.kg : a[2] ? o && o[a[2]] : o; };
    Object.keys(T.food).forEach((k) => { if (/^log/.test(k)) return; const l = T.food[k], z = l[l.length - 1], v = at(k), other = (T.foreign[k] || []).filter((q) => !z || q.t >= z.t); if (z ? J(v) !== J(z.v) && !other.some((q) => J(q.v) === J(v)) : v !== undefined && !(T.foreign[k] || []).some((q) => J(q.v) === J(v)) && !(k in T.brought)) { fail('B', k, k + ' is ' + J(v) + ', he pressed ' + (z ? J(z.v) : 'nothing that stands')); } });
    const have = {}; f.log.forEach((e) => { have[e.t + '|' + e.meal] = e; }); Object.keys(T.food).filter((k) => /^log/.test(k)).forEach((k) => { const q = T.food[k], e = have[q.t + '|' + q.meal]; if (!e) return fail('B', k, q.meal + ' eaten on ' + ymd(q.t) + ' is not in the record any more'); if (e.x !== q.x) fail('B', k, q.meal + ' of ' + ymd(q.t) + ' has size ' + e.x + ', he pressed ' + q.x); });
    f.log.forEach((e) => { const k = e.t + '|' + e.meal; if (!T.food['log|' + k] && !T.foreign['log|' + k]) fail('B', 'x' + k, e.meal + ' of ' + ymd(e.t) + ' is in the record and he took it back or never ate it'); }); if (f.raises.length < T.raises) fail('B', 'raises', 'a raise of the range is gone');
  }
  const put = (k, v, src) => { (T.food[k] = T.food[k] || []).push({ t: p.now, v: JSON.parse(J(v)), src }); };
  const kept = (no, what) => { if (no && p.limit && p.lack) return false;   // not even without the records put aside is there room: then the app has to say so, and it did
    if (no) fail(p.limit ? 'E' : 'W', what, what + ' was refused: ' + no); return !no; };

  // ---- the gym
  const liftTick = (x, z) => ({ lift: lifted(x.key), kg: +z.kg || 0, v: +z.v || 0, test: !!z.test, own: /^x-/.test(x.key), imp: x.imp || '', only: !!x.testOnly });
  function session(date, much) {
    const G = W().G; G.st.date = date; let ss = G.get(date); if (!ss || !ss.steps.length) return; const list = T.sets[date] = T.sets[date] || [], keep = () => { const e = G.keep(); p.now += 20000 + R(4) * MIN / 2; kept(e, 'a press in the session of ' + date); ss = G.get(date); };
    const tick = (x, i) => { const j = x.sets.findIndex((z) => !z.done), z = x.sets[j]; if (j < 0) return; if (x.kind === 'lift') { const l = lifted(x.key), at = date + l; if (G.lacks(x, z) === 'kg' || (x.hasKg && yes(0.05))) { const a = times(l, date), kg = !a || yes(0.3) ? 10 + 2.5 * R(25) : Math.max(5, a.top + pick([-20, -10, -5, 0, 5, 10])); G.setNum(x, j, 'kg', kg); (T.typed[at] = T.typed[at] || []).push(kg); } if (G.lacks(x, z) || yes(0.3)) G.setNum(x, j, 'v', x.unit === 'sec' ? 20 + 5 * R(6) : 4 + R(9)); if (x.leftNow != null && yes(0.3)) x.leftNow = R(6); }
      if (x.kind === 'run') z.sec = 10; z.done = true; G.stamp(ss); if (x.kind === 'run') list.push({ count: 'run' }); else if (x.kind === 'ride') list.push({ count: x.runs ? 'bike' : 'ride' }); else list.push(liftTick(x, z)); };
    const n = much || 1 + R(5); for (let k = 0; k < n; k++) {
      if (!ss || !ss.steps.length) break;   // he took back the only tick of a day that is no longer in his plan: the app has no such day any more and shows the front page
      const a = rnd(), i = R(ss.steps.length), x = ss.steps[i];
      if (a < 0.55) { const at = G.nextStep(ss); if (at < 0) break; const c = yes(0.7) ? at : i, m = 1 + R(4); note('ticks ' + m + ' of ' + ss.steps[c].name + ' on ' + date); for (let q = 0; q < m; q++) tick(ss.steps[c], c); keep(); }
      else if (a < 0.62) { const j = x.sets.findIndex((z) => z.done); if (j < 0) continue; const z = x.sets[j]; note('takes back a tick of ' + x.name); z.done = false; const e = x.kind === 'lift' ? liftTick(x, z) : null, at = list.findIndex((q) => (e ? !q.count && q.lift === e.lift && q.kg === e.kg && q.v === e.v : q.count === (x.kind === 'run' ? 'run' : x.runs ? 'bike' : 'ride'))); if (at >= 0) list.splice(at, 1); keep(); }
      else if (a < 0.78) { if (!W().D.day(new Date(date + 'T12:00:00').getDay())) continue; const v = pick(ss.src == null ? ['full', 'swap'] : ['full', 'swap', 'swap', 'minimum', 'minimum', 'walk']); note('chooses ' + v + ' for ' + date); G.setKept(ss, v); T.chose[date] = v; keep(); }
      else if (a < 0.83) { if (x.kind !== 'lift' || !x.hasKg) continue; const j = x.sets.findIndex((z) => !z.done); if (j < 0) continue; const kg = 5 + 2.5 * R(28); note('types ' + kg + ' kg for ' + x.name); G.setNum(x, j, 'kg', kg); const at = date + lifted(x.key); (T.typed[at] = T.typed[at] || []).push(kg); keep(); }
      else if (a < 0.87) { if (!x.load && !x.orig) continue; note('the gentler one for ' + x.name); G.soften(ss, i); keep(); }
      else if (a < 0.9) { if (x.kind !== 'run' && !(x.runs && x.orig)) continue; note('bike for the runs, or back'); G.bikeForRuns(ss, i, x.kind === 'run' ? 'soreness' : ''); keep(); }
      else if (a < 0.93) { if (x.kind !== 'lift' || x.testOnly) continue; note('adds a set to ' + x.name); G.addSet(x); keep(); }
      else if (a < 0.96 && G.takeAsked) { const m = /says ([\d.]+) kg/.exec(x.must || ''); if (!m || x.sets.some((z) => z.done)) continue; note('takes the ' + m[1] + ' kg of the programme for ' + x.name); G.takeAsked(x); T.took[date + lifted(x.key)] = Math.max(T.took[date + lifted(x.key)] || 0, +m[1]); keep(); }
      check(); G.st.date = date; ss = G.get(date); if (T.sets[date] !== list) break;
    }
    if (yes(0.6) && list.length && G.nextStep && G.get(date)) { note('finishes ' + date); ss = G.get(date); ss.pain = R(3); ss.tight = 'no'; G.finish(ss); keep(); } check(); G.st.date = today();
  }
  const POOL = ['bench-press', 'bench-press', 'back-squat', 'romanian-deadlift', 'hip-thrust', 'db-incline', 'lat-pulldown', 'pull-up', 'split-squat', 'goblet-split', 'goblet-bench', 'pull-through', 'suitcase-carry', 'deadlift', 'db-curl-seat', 'pushdown', 'plank', 'run-easy', 'ride-easy'];
  function days() {
    const D = W().D; T.days = T.days || plan(); const was = J(T.days), text = stored(), m = JSON.parse(was), ds = Object.keys(m), d = +pick(ds), i = R(m[d].length || 1), a = R(12), id = pick(POOL), e = D.ex(id), o = { sets: 2 + R(3) }; if (/^kg/.test(e.count) && yes(0.6)) o.kg = 5 + 2.5 * R(24); const it = id + '@' + (o.kg || '') + '*' + (e.count === 'km' ? 1 : o.sets), free = WD.filter((q) => !m[q]); let no = '', typed = null, count = false;
    if (a < 3) { note('adds ' + it + ' to day ' + d); no = D.add(d, id, o); m[d].push(it); typed = [id, o.kg]; } else if (a === 3 && m[d][i]) { note('puts ' + it + ' in place of ' + m[d][i] + ' on day ' + d); no = D.replace(d, i, id, o); m[d][i] = it; typed = [id, o.kg]; }
    else if (a === 4 && m[d].length > 2) { note('takes out ' + m[d][i] + ' of day ' + d); no = D.remove(d, i); m[d].splice(i, 1); } else if (a === 5 && m[d][i + 1]) { note('moves ' + m[d][i]); no = D.move(d, i, 1); const t = m[d][i]; m[d][i] = m[d][i + 1]; m[d][i + 1] = t; }
    else if (a === 6 && m[d][i] && !/^(runs|ride|finisher)/.test(m[d][i])) { const it0 = D.items(d)[i], x = it0.p ? D.TWIN[it0.p] : it0.x, ex = D.ex(x); if (!/^kg/.test(ex.count)) return; const kg = 5 + 2.5 * R(24); note('his own numbers for ' + x + ' on day ' + d + ': ' + kg + ' kg'); no = D.numbers(d, i, { sets: 3, kg }); m[d][i] = x + '@' + kg + '*3'; typed = [x, kg]; }
    else if (a === 7 && free.length) { const to = pick(free); note('moves day ' + d + ' to ' + to); no = D.moveDay(d, to); m[to] = m[d]; delete m[d]; } else if (a === 8 && free.length > 1) { const to = pick(free); note('copies day ' + d + ' to ' + to); no = D.copyDay(d, to); m[to] = m[d].slice(); }
    else if (a === 9 && ds.length > 3) { note('takes out day ' + d); no = D.removeDay(d); delete m[d]; } else if (a === 10) { note('Back to my programme'); no = D.programme(); Object.keys(m).forEach((q) => delete m[q]); [1, 3, 4, 5].forEach((q) => { m[q] = D.programmeItems(q).map((z) => z.p); }); count = !D.isPlain(); }
    else if (a === 11 && T.hist.length) { note('Undo of his days'); no = D.undo(); if (kept(no, 'Undo')) T.days = T.hist.pop(); return check(); } else return;
    if (!kept(no, 'a change of his days')) return; if (typed && typed[1]) { const l = lifted('x-' + typed[0]); (T.plan[l] = T.plan[l] || []).push({ kg: typed[1], day: today() }); } if (stored() !== text) T.hist.push(JSON.parse(was)); T.days = m; if (T.hist.length > 40) T.hist.shift(); check();
  }

  // ---- food
  const IDS = ['koshari', 'ful-salad', 'omelette', 'oats-milk', 'ful-egg-bread'], g5 = () => 50 + 5 * R(60);
  function eat(w, id) { const n = (w.F.S().log || []).length; w.press({ eat: id }); const l = food() ? food().log : []; T.food['log|' + p.now + '|' + id] = { t: p.now, meal: id, x: 1 }; if (l.length <= n && p.limit) fail('E', 'eat', 'a meal pressed on a full phone was not kept'); }
  function other() {   // another phone of his: its presses are older or newer than those here, never at the same moment
    const back = p.now, q = phone(p.now - (1 + R(60)) * 3600e3 - 777, {}), w = q.open(), T2 = {}; for (let k = 0; k < 4; k++) { q.now += 7 * MIN + 13; if (q.now >= back) break; const id = pick(IDS), a = R(5); if (a < 2) { w.F.eat(id); T2['log|' + q.now + '|' + id] = [{ t: q.now, v: 1 }]; } else if (a === 2) { const v = [['ful-boiled', g5()]]; w.F.setMeal(id, { parts: v, weighed: ymd(q.now) }, 'x'); T2['meals|' + id + '|parts'] = [{ t: q.now, v }]; } else if (a === 3) { const kg = 60 + R(20); w.F.weight(kg); T2['kg|' + w.F.today()] = [{ t: q.now, v: kg }]; } else { const v = 2 + R(3); w.F.setting('usual', v, 'x'); T2['set|usual'] = [{ t: q.now, v }]; } } return { text: w.F.fileText(), foreign: T2 };
  }
  function foods(kind) {
    const w = W(), F = w.F, id = pick(IDS); let no = '';
    const a = kind == null ? R(20) : kind;
    if (a < 4) { note('eats ' + id); eat(w, id); } else if (a === 4) { const l = F.S().log, e = l[l.length - 1]; if (!e) return; const k = 'log|' + e.t + '|' + e.meal; if (!T.food[k]) return; if (yes(0.5)) { note('takes back ' + e.meal); no = F.takeBack(e.n); if (!no) delete T.food[k]; } else { const x = pick([0.5, 1.5, 2]); note('size ' + x + ' of ' + e.meal); no = F.size(e.n, x); if (!no) T.food[k].x = x; } }
    else if (a < 7) { const v = [['ful-boiled', g5()], ['rice-cooked', g5()]]; note('weighs ' + id + ' ' + J(v)); no = F.setMeal(id, { parts: v, weighed: F.today() }, 'Weighed'); if (!no) put('meals|' + id + '|parts', v); } else if (a === 7) { const v = pick(['love', 'fine', 'no']); note('taste of ' + id + ': ' + v); no = F.setMeal(id, { taste: v }, 'Taste'); if (!no) put('meals|' + id + '|taste', v); }
    else if (a === 8) { const v = 300 + 10 * R(60), has = T.pot && F.S().pots[T.pot]; note('weighs a pot, ' + v + ' g'); const r = F.setPot(has ? T.pot : '', { en: 'Tray', parts: [['ful-boiled', v]], cooked: v - 50, usual: 200, state: 'cooked', weighed: F.today() }); no = r.bad; if (!no) { T.pot = r.id; put('pots|' + r.id + '|cooked', v - 50); } }
    else if (a === 9) { const kg = 60 + 0.5 * R(40); note('body weight ' + kg); no = F.weight(kg); if (!no) put('kg|' + F.today(), kg); } else if (a === 10) { const k = pick(['usual', 'cm']), v = k === 'cm' ? 160 + R(25) : 2 + R(3); note('setting ' + k + ' ' + v); no = F.setting(k, v, 'Setting'); if (!no) put((k === 'cm' ? 'me|' : 'set|') + k, v); }
    else if (a === 11) { if (yes(0.4)) { note('raises the range'); no = F.raise(100); if (!no) T.raises++; } else { const v = 10 + R(30), old = T.bar && F.S().foods[T.bar]; note('a food of his own, protein ' + v); const r = F.setFood(old ? T.bar : '', { en: 'Bar', usual: 60, per100: { p: v, kcal: 388, c: 40, f: 12 } }); no = r.bad; if (!no) { T.bar = r.id; put('foods|' + r.id + '|per100', { p: v, kcal: 388, c: 40, f: 12 }); } } }
    else if (a === 12) { if (T.draft) { note('throws the half-done weighing away'); w.press({ dropdraft: '1' }); w.press({ dropok: '1' }); T.draft = null; } else { const g = String(100 + R(300)), nm = 'Half ' + p.now; note('begins to weigh ' + nm); if (w.X.st.draft) w.X.st.draft = null; w.press({ new: 'meal' }); w.type('draft.name', nm); w.press({ addpart: '1' }); w.press({ pick: 'ful-boiled' }); g.split('').forEach((k) => w.press({ key: k })); w.press({ pok: '1' }); w.press({ go: pick(['eat', 'shop', 'settings']) === 'shop' ? 'settings' : 'eat' }); T.draft = { name: nm, parts: [['ful-boiled', +g]] }; } }
    else if (a === 13) { note('makes a copy'); T.files.push({ text: F.fileText(), foreign: {}, sets: J(T.sets) }); if (T.files.length > 4) T.files.shift(); } else if (a < 16) { const f = yes(0.5) || !T.files.length ? other() : pick(T.files), l = F.look(f.text); note('puts back a copy ' + (f.sets ? 'of this phone' : 'of another phone')); if (l.bad) return fail('B', 'copy', l.bad); Object.keys(f.foreign).forEach((k) => { T.foreign[k] = (T.foreign[k] || []).concat(f.foreign[k]); T.brought[k] = 1; }); no = F.putBack(l); if (f.sets && !no) { const o = JSON.parse(f.sets); Object.keys(o).forEach((d) => { if (!(T.sets[d] || []).length && o[d].length && saved()[d]) { T.sets[d] = o[d]; } }); w.G.load(); } }
    else if (a === 16 || a === 17) { const l = F.asides(); if (!l.length) return; const x = pick(l); note('brings back the record put aside on ' + ymd(x.at)); no = F.restore(x.at); }
    else if (a === 18) { const m = F.meal('koshari'); if (!m || /[",]/.test(m.name)) return; const t = F.sheets().meals.split('\r\n'), i = t.findIndex((x) => /,koshari,/.test(x)), c = t[i].split(','), v = J(m.parts), g = g5(); c[5] = String(g); t[i] = c.join(','); const r = F.lookSheet(t.join('\r\n')); if (r.changed.length !== 1) return; note('a spreadsheet: koshari ' + g + ' g'); no = F.takeSheet(r, false); if (!no) { const n = JSON.parse(v); n[0][1] = g; put('meals|koshari|parts', n, 'sheet'); } }
    else { const u = F.sheetLast && F.sheetLast(); if (!u) return; note('Undo of the spreadsheet'); no = F.undoSheet().bad; if (!no) { const l = T.food['meals|koshari|parts'] || []; T.food['meals|koshari|parts'] = l.filter((q) => !(q.src === 'sheet' && Math.abs(q.t - u.t) < 1000)); } }
    kept(no, 'a press in Food'); p.now += 1000; check();
  }

  // ---- windows, a closed phone, a full one
  function change() {
    const old = W(); if (wins.length === 1 || yes(0.3)) { note('opens another window'); wins = [old, p.open()]; cur = 1; } else { cur = 1 - cur; note('goes on in the other window'); }
    const w = W(); if (w.rule && !w.mine()) { const was = J(Object.assign({}, p.store, { 'gym-window': '' })), S = w.G.st, ss = w.G.get(today()); w.press({ eat: 'koshari' }); w.F.eat('koshari'); w.D.add(+Object.keys(plan())[0], 'plank'); if (ss && ss.steps.length) { const z = ss.steps[0].sets.find((q) => !q.done); if (z) z.done = true; w.G.keep(); } void S; if (J(Object.assign({}, p.store, { 'gym-window': '' })) !== was) fail('W', 'stale', 'the window he did not touch last wrote'); w.D.win.take(); wins[cur] = p.open(); }
    else if (!w.rule && yes(0.5)) { w.back(); w.G.load(); }
    if (wins.length === 2 && w.rule && wins[1 - cur].mine() && wins[1 - cur] !== W()) fail('W', 'two', 'two windows both write'); check();
  }
  function closed() { note('closes the phone and opens the app again'); wins = [p.open()]; cur = 0; check(); }
  function full() { const a = p.store['food-v1-asides']; if (!a || a.length < 3000) return; note('the phone is full'); p.limit = J(p.store).length + 40; const n = R(3); p.now += MIN; if (n === 0) foods(0); else if (n === 1) foods(5); else { const d = trained().pop(); if (saved()[today()] || W().G.get(today())) session(today(), 1); else if (d) foods(0); } p.limit = 0; }

  // ---- 20 weeks, with one break of two to four weeks
  const from = 14 + R(80), len = 14 + R(15); try {
    for (let k = 0; k < 140; k++) {
      p.now = START + k * DAY + R(120) * MIN; if (new Date(p.now).getHours() < 7) p.now += 3600e3; const away = k >= from && k < from + len; note(away ? 'no session, day ' + k : 'day ' + k); if (yes(away ? 0.1 : 0.3)) closed(); else check();
      let n = yes(0.12) ? 6 + R(10) : R(4), done = false; while (n-- > 0) { p.now += (1 + R(25)) * MIN; const a = rnd(); if (a < 0.6) foods(); else if (a < 0.72) days(); else if (a < 0.82) change(); else if (a < 0.86) closed(); else if (a < 0.9) full(); else if (a < 0.96 && !away) { session(today()); done = true; } else if (!away) { const d = ymd(p.now - (1 + R(6)) * DAY); if (!(T.sets[d] || []).length) { note('enters ' + d + ' later'); session(d, 3 + R(4)); } } }
      if (!away && !done && yes(0.8)) { p.now = Math.max(p.now, noon(today()) + 4 * 3600e3); session(today(), 5 + R(10)); if (yes(0.3)) { p.now += 5 * MIN; foods(); } }
    }
  } catch (e) { fail('X', 'x', 'STOPPED: ' + String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  return fails;
}

// Memory: every 5 runs go to a program of their own with at most 600 MB, one after the other, so nothing piles up on the PC
if (process.argv.includes('--part')) { const o = []; for (let i = FROM; i < FROM + RUNS; i++) o.push(...run(i)); fs.writeSync(1, J({ peak: process.resourceUsage().maxRSS / 1024, found: o.map((f) => Object.assign(f, { text: f.text.slice(0, 600) })) })); process.exit(0); }
const all = [], t0 = Date.now(), end = SHOW ? SHOW + 1 : FROM + RUNS; let peak = 0; if (SHOW) all.push(...run(SHOW));
else for (let i = FROM; i < end; i += 5) { const r = JSON.parse(require('child_process').execFileSync(process.execPath, ['--max-old-space-size=600', __filename, '--part', '--at', ROOT, '--from', String(i), '--runs', String(Math.min(5, end - i))], { maxBuffer: 1 << 28, windowsHide: true, encoding: 'utf8' })); all.push(...r.found); peak = Math.max(peak, r.peak); r.found.forEach((x) => console.log('   as it goes: run ' + x.run + ' ' + x.kind + ' ' + x.day + ', after "' + x.doing + '": ' + x.text.slice(0, 200))); if ((i - FROM + 5) % 100 === 0) console.log('   ' + (i - FROM + 5) + ' runs done, ' + all.length + ' found'); }
const NAME = { A: 'a weight above rule 1', P: 'the old weight after a break', B: 'a press in Food is gone', C: 'the version of a day changed without his press', D: 'a half-done weighing is gone', E: 'a full phone', T: 'a tick is not in the saved session', G: 'a change of his days is gone', W: 'two windows', Y: 'a second tap did something', X: 'the app stopped' };
Object.keys(NAME).forEach((k) => { const l = all.filter((f) => f.kind === k), r = [...new Set(l.map((f) => f.run))]; if (!l.length) return; console.log('FOUND ' + k + ' (' + NAME[k] + ') in ' + r.length + ' of ' + (end - (SHOW || FROM)) + ' runs: ' + r.slice(0, 12).join(', ')); l.slice(0, +arg('lines', 2)).forEach((f) => console.log('      run ' + f.run + ', ' + f.day + ', after "' + f.doing + '": ' + f.text.slice(0, 400))); });
console.log((all.length ? all.length + ' found' : 'none found') + ' in ' + (end - (SHOW || FROM)) + ' runs of 20 weeks, from run ' + (SHOW || FROM) + ', ' + Math.round((Date.now() - t0) / 1000) + ' s' + (peak ? ', at most ' + Math.round(peak) + ' MB' : '')); process.exit(all.length ? 1 : 0);
