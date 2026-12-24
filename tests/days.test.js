// His own days, exercises and times, without a browser: the real files run in a small stand-in for the phone (its storage and its clock). Made-up sessions only.
// Run: node tests/days.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..');
const SRC = ['gym-plan.js', 'gym-fill.js', 'exercises.js', 'days.js', 'rest.js', 'engine.js'].map((f) => [f, new vm.Script(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f })]);
let n = 0; const fails = [], J = JSON.stringify, C = (x) => JSON.parse(J(x));
const t = (name, fn) => { try { fn(); n++; console.log('ok   ' + name); } catch (e) { fails.push(name + '\n     ' + String(e.stack).split('\n').slice(0, 4).join('\n     ')); } };
// a phone: { store, now, full }; boot() opens the app on it
function phone(now, store) {
  const p = { store: store || {}, now: new Date(now).getTime(), full: false, at: (x) => { p.now = new Date(x).getTime(); } };
  p.boot = (change) => {
    const D = Date, F = function (...a) { return a.length ? new D(...a) : new D(p.now); }; F.prototype = D.prototype; F.now = () => p.now; F.parse = D.parse; F.UTC = D.UTC;
    const ls = { getItem: (k) => (k in p.store ? p.store[k] : null), setItem: (k, v) => { if (p.full || (p.limit && J(p.store).length - String(p.store[k] || '').length + String(v).length > p.limit)) throw new Error('full'); p.store[k] = String(v); }, removeItem: (k) => { delete p.store[k]; } };
    const w = { localStorage: ls, Date: F, console, atob: (s) => Buffer.from(s, 'base64').toString('binary') }; w.window = w; const ctx = vm.createContext(w); SRC.forEach(([f, s]) => { s.runInContext(ctx); if (f === 'exercises.js' && change) change(w.GymList); }); p.G = w.GE; p.D = w.GD; p.L = w.GymList; return p;
  };
  return p.boot();
}
const EQ = { handle: 5, dbMax: 50, cableStep: 2.5, dbStep: 5, equipSet1812: 1, sent: {}, sessions: {} };
const add = (d, k) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + k); return x.toISOString().slice(0, 10); };
let seed = 7; const rnd = (k) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % k; };
const nums = (ss) => ss.steps.map((x) => [x.key, x.guide, x.kind === 'run' ? x.sets.length : x.sets.map((z) => [z.kg, z.v, z.min, !!z.test])]);
// does a whole day: ticks everything, with these answers; gives the saved record
function doDay(p, date, o) {
  o = o || {}; p.at(date + 'T16:00:00'); const G = p.G; G.st.date = date; const ss = G.get(date); assert(ss, 'no session on ' + date);
  ss.steps.forEach((x, i) => { if (o.skip && o.skip(x)) return; x.sets.forEach((z, j) => { if (G.lacks(x, z) === 'kg') G.setNum(x, j, 'kg', 40); if (o.v && x.kind === 'lift') z.v = o.v(x, z); if (G.lacks(x, z)) G.setNum(x, j, 'v', 8); z.done = true; G.stamp(ss); p.now += 60000; }); if (x.leftNow != null && o.left != null) x.leftNow = o.left; });
  ss.pain = 1; ss.tight = 'no'; G.finish(ss); assert.strictEqual(G.keep(), ''); p.now += 3 * 3600e3; return JSON.parse(p.store['ttc-gym-session-v1']).sessions[date];
}

t('without changes it is the programme of 16/12: four days, and every exercise of each is found in the plan', () => {
  const p = phone('2026-12-28T10:00:00'); assert(p.D.isPlain()); assert.deepStrictEqual(C(p.D.dows()), [1, 3, 4, 5]); assert(!('gym-plan-mine-v1' in p.store));
  ['2026-12-28', '2026-12-30', '2026-12-31', '2027-01-01'].forEach((d) => { const ss = p.G.get(d); assert.strictEqual(ss.src, ss.dow); const it = p.D.items(ss.dow); assert.deepStrictEqual(C(ss.steps.filter((x) => !x.testOnly).map((x) => x.item)), C(it.map((x, i) => i)), d); });
});

t('the list: over 150 exercises, each with muscles, equipment, a way of counting and a line how; every one that loads the lower back has a gentler one that does not; no picture', () => {
  const p = phone('2026-12-28T10:00:00'), a = p.L.all, ids = {}; assert(a.length >= 150, a.length); assert(p.D.find({}).length >= 150, 'home');
  a.forEach((e) => { assert(!ids[e.id], 'twice ' + e.id); ids[e.id] = 1; assert(e.name && p.L.muscles.includes(e.main) && e.kit.length && e.kit.every((k) => p.L.kit[k]) && /^(kg|reps|sec|kgsec|km)$/.test(e.count) && e.how.length > 8 && e.how.length < 90 && e.lo > 0 && e.hi >= e.lo && e.sets > 0, J(e)); if (e.back) { const g = p.D.ex(e.back); assert(g && !g.back && !g.away, e.id + ' to ' + e.back); } assert(!/\.(png|jpg|gif)|http/.test(J(e))); });
  ['squat', 'hipthrust', 'rdl', 'carry', 'runs'].forEach((k) => assert(p.D.ex(p.D.TWIN[k]).back, k + ' is swapped by the programme for a sore back, so it must be marked')); Object.keys(p.D.TWIN).forEach((k) => assert(p.D.ex(p.D.TWIN[k]), k));
  assert(p.D.find({ text: 'dumbell' }).length === 0 && p.D.find({ text: 'pull up' }).some((e) => e.id === 'pull-up')); assert(p.D.find({ muscle: 'Chest', kit: 'dumbbells' }).every((e) => e.main === 'Chest' && /dumbbell/.test(e.kit.join())));
});

t('all four days moved one weekday on, twelve weeks long: every weight, rep and run is what the programme gives on its own days', () => {
  const a = phone('2026-12-27T10:00:00', { 'ttc-gym-session-v1': J(EQ) }), b = phone('2026-12-27T10:00:00', { 'ttc-gym-session-v1': J(EQ) }); [[5, 6], [4, 5], [3, 4], [1, 2]].forEach((m) => assert.strictEqual(b.D.moveDay(m[0], m[1]), '')); assert.deepStrictEqual(C(b.D.dows()), [2, 4, 5, 6]); let sets = 0;
  for (let w = 0; w < 12; w++) [0, 2, 3, 4].forEach((o) => { const d = add('2026-12-28', w * 7 + o), e = add(d, 1); a.at(d + 'T10:00:00'); b.at(e + 'T10:00:00'); const x = a.G.get(d), y = b.G.get(e); assert.strictEqual(J(nums(y)), J(nums(x)), 'week ' + (w + 1) + ' ' + d); sets += x.steps.length; const s0 = seed, k = { left: 2 + rnd(5), v: (q, z) => (+z.v || 8) + (rnd(3) ? 0 : -1) }; const s1 = seed; void s0; const ra = doDay(a, d, k); seed = s1; const rb = doDay(b, e, k); assert.strictEqual(rb.src, [1, 3, 4, 5][[0, 2, 3, 4].indexOf(o)]); assert(!('src' in ra)); assert.deepStrictEqual(rb.exercises, ra.exercises); }); assert(sets > 200);
});

t('two days that changed places in one week: the bench of Monday, done on Thursday, still counts for next Monday', () => {
  const p = phone('2026-12-27T10:00:00', { 'ttc-gym-session-v1': J(EQ) }); doDay(p, '2026-12-28'); p.at('2027-01-03T10:00:00'); assert.strictEqual(p.D.moveDay(1, 4), ''); assert.deepStrictEqual([p.D.day(1).src, p.D.day(4).src], [4, 1]); doDay(p, '2027-01-04'); doDay(p, '2027-01-07', { v: (x, z) => 10, left: 9 });
  p.at('2027-01-11T10:00:00'); const h = p.G.get('2027-01-14').steps.filter((x) => x.key === 'bench')[0], w = JSON.parse(p.store['ttc-gym-session-v1']).sessions['2027-01-07'].exercises.filter((e) => e.key === 'bench')[0].sets[0].kg; assert(h.sets[0].kg >= w, h.sets[0].kg + ' after ' + w);
});

t('an exercise of his own never moves the numbers of the programme, and its weight comes from his own last time', () => {
  const p = phone('2026-12-27T10:00:00', { 'ttc-gym-session-v1': J(EQ) }); doDay(p, '2026-12-28'); p.at('2026-12-29T10:00:00'); const was = J(nums(p.G.build('2027-01-04', 'full')));
  assert.strictEqual(p.D.addDay(2), ''); assert.strictEqual(p.D.add(2, 'bench-press', { kg: 90 }), ''); assert.strictEqual(p.D.add(2, 'db-curl-seat'), ''); const ss = p.G.get('2026-12-29'); assert.strictEqual(ss.src, null); assert.deepStrictEqual(C(ss.steps.map((x) => [x.key, x.sets.length, x.sets[0].kg, x.sets[0].v])), [['x-bench-press', 3, 90, 6], ['x-db-curl-seat', 3, '', 8]]);
  assert.strictEqual(p.G.lacks(ss.steps[1], ss.steps[1].sets[0]), 'kg', 'a blank weight must be asked'); const r = doDay(p, '2026-12-29', { v: () => 7 }); assert.strictEqual(r.src, 0); assert.strictEqual(r.exercises[0].key, 'x-bench-press');
  assert.strictEqual(J(nums(p.G.build('2027-01-04', 'full'))), was); p.at('2027-01-05T10:00:00'); const nx = p.G.get('2027-01-05'); assert.deepStrictEqual(C(nx.steps.map((x) => [x.sets[0].kg, x.sets[0].v])), [[90, 7], [40, 8]]); assert(nx.steps[0].sets[0].last.kg === 90);
});

t('his own bench starts from the last bench of the programme; a weight he sets later wins; sets and rest of a programme lift can change without leaving the programme', () => {
  const p = phone('2026-12-27T10:00:00', { 'ttc-gym-session-v1': J(EQ) }); doDay(p, '2026-12-28'); p.at('2026-12-29T10:00:00'); p.D.addDay(2); p.D.add(2, 'bench-press'); assert.strictEqual(p.G.build('2026-12-29', 'full').steps[0].sets[0].kg, 40);
  p.D.numbers(2, 0, { kg: 55 }); assert.strictEqual(p.G.build('2026-12-29', 'full').steps[0].sets[0].kg, 55); assert.strictEqual(p.D.numbers(4, 0, { sets: 4, rest: 200 }), ''); const x = p.G.build('2026-12-31', 'full'), plain = phone('2026-12-29T10:00:00', C(p.store)); void plain; assert(p.D.items(4)[0].p); const q = x.steps.filter((s) => s.item === 0)[0]; assert.strictEqual(q.sets.length, 4); assert.strictEqual(q.rest, 200); assert(p.D.numbers(1, 0, { sets: 9 }), 'the runs keep the programme\'s numbers');
});

t('2,000 random changes: nothing breaks, a reopened app shows the same days, sessions are never touched, and Undo leads back step by step', () => {
  const p = phone('2026-12-27T10:00:00', { 'ttc-gym-session-v1': J(EQ) }); doDay(p, '2026-12-28'); p.at('2026-12-29T10:00:00'); const ses = p.store['ttc-gym-session-v1'], ids = p.L.all.map((e) => e.id), pick = (a) => a[rnd(a.length)]; let trail = [], did = 0;
  for (let i = 0; i < 2000; i++) { const D = p.D, before = J([D.dows().map((d) => D.day(d)), D.own()]), d = pick(C(D.dows())), l = D.items(d), k = l.length ? rnd(l.length) : 0, op = rnd(14); let r;
    if (op === 0) r = D.addDay(rnd(7)); else if (op === 1) r = D.removeDay(d); else if (op === 2) r = D.moveDay(d, (d + 1 + rnd(6)) % 7); else if (op === 3) r = D.free().length ? D.copyDay(d, pick(C(D.free()))) : ''; else if (op === 4) r = D.rename(d, 'Day ' + i); else if (op === 5) r = D.times(d, (5 + rnd(17)) + ':' + ('0' + rnd(60)).slice(-2), 5 + rnd(100)); else if (op < 8) r = D.add(d, pick(ids)); else if (op === 8) r = l.length ? D.replace(d, k, pick(ids)) : ''; else if (op === 9) r = l.length ? D.remove(d, k) : ''; else if (op === 10) r = D.move(d, k, rnd(2) ? 1 : -1); else if (op === 11) r = l.length ? D.numbers(d, k, { sets: 1 + rnd(6), rest: rnd(300) }) : ''; else if (op === 12) r = l.length ? D.numbers(d, k, { lo: 1 + rnd(20), kg: rnd(80) }) : ''; else { r = D.addOwn({ name: 'Mine ' + i, main: pick(C(p.L.muscles)), count: pick(['kg', 'reps', 'sec', 'km']), back: pick(['yes', 'no', 'unsure']) }); r = r.bad || ''; p.now += 1000; }
    const after = J([D.dows().map((q) => D.day(q)), D.own()]); if (r) assert.strictEqual(after, before, 'refused but changed: ' + r); if (after !== before) { trail.push(before); did++; } if (trail.length > 40) trail.shift(); assert(D.dows().length >= 1);
    if (i % 20 === 0) { p.boot(); assert.strictEqual(J([p.D.dows().map((q) => p.D.day(q)), p.D.own()]), after, 'after reopening'); }
    if (i % 10 === 0) p.D.dows().forEach((q) => { const date = add('2027-01-03', q || 7); ['full', 'swap', 'walk'].forEach((v) => { const b = p.G.build(date, v), u = {}; b.steps.forEach((x) => { assert(!u[x.id], 'same id ' + x.id); u[x.id] = 1; assert(x.name && x.guide && x.sets.length, J(x)); assert(!/undefined|NaN|null/.test(x.guide + x.name + x.notes.join()), J(x)); if (v !== 'full') assert(!x.load, v + ' still has ' + x.name); if (x.load) assert(p.G.softName(x, b.src), x.name); }); assert.strictEqual(b.steps.length >= p.D.items(q).filter((it) => !it.p).length || v === 'walk', true); }); });
    if (i % 100 === 99) { for (let u = trail.length; u--;) { assert.strictEqual(p.D.undo(), ''); assert.strictEqual(J([p.D.dows().map((q) => p.D.day(q)), p.D.own()]), trail[u], 'undo ' + u); } trail = []; } }
  assert(did > 1000, did); assert.strictEqual(p.store['ttc-gym-session-v1'], ses); assert(J(p.store).length < 1.5e6, 'storage ' + J(p.store).length); p.D.programme(); assert(p.D.isPlain()); assert.strictEqual(p.D.undo(), ''); assert(!p.D.isPlain(), 'Undo brings his days back');
});

t('a session that is done opens with the plan it was done with, and only a correction changes it', () => {
  const p = phone('2026-12-27T10:00:00', { 'ttc-gym-session-v1': J(EQ) }); doDay(p, '2026-12-28', { skip: (x) => x.key === 'sideplank' || x.key === 'bench' }); const s0 = p.store['ttc-gym-session-v1'], names = p.G.build('2026-12-28', 'full').steps.map((x) => x.name).join(); p.at('2026-12-28T20:00:00');
  p.D.remove(1, 1); p.D.add(1, 'push-up'); p.D.rename(1, 'New'); const td = p.G.get('2026-12-28'); assert.strictEqual(td.steps.map((x) => x.name).join(), names, 'the evening of the same day'); assert.strictEqual(p.G.keep(), ''); assert.strictEqual(p.store['ttc-gym-session-v1'], s0);
  p.at('2027-01-05T10:00:00'); p.D.removeDay(1); p.boot(); const old = p.G.get('2026-12-28'); assert.strictEqual(old.steps.map((x) => x.name).join(), names); p.G.st.date = '2026-12-28'; p.G.keep(); assert.strictEqual(p.store['ttc-gym-session-v1'], s0);
  const i = old.steps.findIndex((x) => x.key === 'squat'); p.G.setNum(old.steps[i], 0, 'kg', 61); p.G.keep(); const a = JSON.parse(s0).sessions['2026-12-28'], b = JSON.parse(p.store['ttc-gym-session-v1']).sessions['2026-12-28']; const e = b.exercises.filter((q) => q.key === 'squat')[0]; assert.strictEqual(e.sets[0].kg, 61); assert.strictEqual(a.exercises.length, b.exercises.length); assert.strictEqual(a.day, b.day); assert.strictEqual(a.start + a.end, b.start + b.end);
  assert.strictEqual(p.G.get('2027-01-11'), null, 'a day taken out is no training day');
});

t('the day changed in the middle of a session: every tick stays, what is new is there, and the record holds all of it', () => {
  const p = phone('2026-12-28T16:00:00', { 'ttc-gym-session-v1': J(EQ) }), G = p.G; G.st.date = '2026-12-28'; let ss = G.get('2026-12-28'); const sq = ss.steps.filter((x) => x.key === 'squat')[0]; [0, 1].forEach((j) => { G.setNum(sq, j, 'kg', 50); sq.sets[j].done = true; G.stamp(ss); }); assert.strictEqual(G.keep(), '');
  const at = p.D.items(1).findIndex((x) => x.p === 'squat'); p.D.remove(1, at); p.D.add(1, 'face-pull', { kg: 15 }); p.D.numbers(1, 1, { sets: 5 }); ss = G.get('2026-12-28'); assert.strictEqual(ss.steps.filter((x) => x.key === 'squat')[0].sets.length, 2); const fp = ss.steps.filter((x) => x.key === 'x-face-pull')[0]; assert.strictEqual(fp.sets[0].kg, 15); fp.sets[0].done = true; assert.strictEqual(G.keep(), '');
  p.D.numbers(1, p.D.items(1).length - 1, { kg: 17.5, sets: 4 }); ss = G.get('2026-12-28'); const f2 = ss.steps.filter((x) => x.key === 'x-face-pull')[0]; assert.deepStrictEqual(C(f2.sets.map((z) => z.kg)), [15, 17.5, 17.5, 17.5]); G.keep(); p.boot(); p.G.st.date = '2026-12-28'; const r = JSON.parse(p.store['ttc-gym-session-v1']).sessions['2026-12-28']; assert.deepStrictEqual(r.exercises.map((e) => [e.key, e.sets.length]), [['squat', 2], ['x-face-pull', 1]]);
  p.D.removeDay(1); ss = p.G.get('2026-12-28'); assert(ss && ss.steps.some((x) => x.key === 'squat' && x.sets[0].done), 'the day taken out in the middle: the session is still there'); p.G.keep(); assert.deepStrictEqual(JSON.parse(p.store['ttc-gym-session-v1']).sessions['2026-12-28'].exercises.length, 2);
});

t('the gentler one for today: the record says so, it opens the same after the app was closed, and the plan stays', () => {
  const p = phone('2026-12-31T16:00:00', { 'ttc-gym-session-v1': J(EQ) }), G = p.G; G.st.date = '2026-12-31'; let ss = G.get('2026-12-31'), i = ss.steps.findIndex((x) => x.key === 'rdl'), names = ss.steps.length; G.soften(ss, i); assert.strictEqual(ss.steps[i].name, 'Cable pull-through'); ss.steps[i].sets.forEach((z) => { z.kg = 20; z.done = true; }); assert.strictEqual(G.keep(), ''); delete p.store['gym-day-v1']; p.boot(); ss = p.G.get('2026-12-31'); assert.strictEqual(ss.steps.length, names); assert.strictEqual(ss.steps[i].name, 'Cable pull-through'); assert(ss.steps[i].sets.every((z) => z.done)); assert(p.D.isPlain());
  p.D.addDay(6); p.D.add(6, 'deadlift', { kg: 80 }); p.at('2027-01-02T16:00:00'); ss = p.G.get('2027-01-02'); assert(ss.steps[0].load && ss.steps[0].softName); p.G.soften(ss, 0); assert(!ss.steps[0].load); p.G.soften(ss, 0); assert.strictEqual(ss.steps[0].name, 'Deadlift');
});

t('an update that drops an exercise from the list: his day keeps it, with its name, numbers and way of counting', () => {
  const p = phone('2026-12-29T10:00:00', { 'ttc-gym-session-v1': J(EQ) }); p.D.addDay(2); p.D.add(2, 'farmer-walk' in {} ? '' : 'plank'); p.D.add(2, 'deadlift', { kg: 80 }); const keep = p.store['gym-plan-mine-v1']; p.boot((L) => { L.all = L.all.filter((e) => e.id !== 'plank' && e.id !== 'deadlift'); }); assert(!p.D.bad()); const b = p.G.build('2026-12-29', 'full'); assert.deepStrictEqual(C(b.steps.map((x) => [x.name, x.unit, x.sets.length, x.load])), [['Plank', 'sec', b.steps[0].sets.length, false], ['Deadlift', 'reps', 3, true]].map((x, i) => (i ? [x[0], x[1], b.steps[1].sets.length, true] : x))); assert.strictEqual(b.steps[1].sets[0].kg, 80); assert.strictEqual(p.store['gym-plan-mine-v1'], keep);
});

t('days that cannot be read: the programme is shown, nothing is written over them, and going back to the programme puts them aside', () => {
  ['{"v":1,"days":{', '{"v":1,"days":{"9":{}},"own":[],"undo":[],"was":{}}', '[]', '{"v":2}'].forEach((raw) => { const p = phone('2026-12-29T10:00:00', { 'ttc-gym-session-v1': J(EQ), 'gym-plan-mine-v1': raw }); assert(p.D.bad(), raw); assert.strictEqual(p.G.build('2026-12-28', 'full').steps.length > 5, true); assert(/cannot be read/.test(p.D.add(1, 'plank'))); assert.strictEqual(p.store['gym-plan-mine-v1'], raw); assert.strictEqual(p.D.programme(), ''); assert.strictEqual(p.store['gym-plan-mine-v1-unreadable'], raw); assert(!p.D.bad()); assert.strictEqual(p.D.add(1, 'plank'), ''); });
});

t('a full phone says the change was not kept, and shows the days as they were', () => { const p = phone('2026-12-29T10:00:00', { 'ttc-gym-session-v1': J(EQ) }); p.D.add(1, 'plank'); const a = J(p.D.items(1)); p.full = true; assert(/full/.test(p.D.add(1, 'plank'))); assert.strictEqual(J(p.D.items(1)), a); p.full = false; });

t('runs and a deadlift under two days apart are named', () => { const p = phone('2026-12-29T10:00:00'); assert(!p.D.close()); p.D.moveDay(1, 2); assert(!p.D.close(), 'Tuesday and Thursday are two days apart'); p.D.moveDay(2, 6); p.D.moveDay(4, 0); assert(p.D.close(), 'Saturday and Sunday'); });

// ---- mends after the fresh check of 24/12/2026: each of these failed on the version it checked (d1630b9)
t('moving an exercise and moving it back changes nothing in 30 weeks, the pull-up test of the test week included', () => {
  const a = phone('2026-12-24T10:00:00', { 'ttc-gym-session-v1': J(EQ) }), b = phone('2026-12-24T10:00:00', { 'ttc-gym-session-v1': J(EQ) }); [1, 3, 4, 5].forEach((d) => { b.D.move(d, 0, 1); b.D.move(d, 0, 1); }); let tests = 0;
  const sum = (ss) => ss.steps.map((x) => [x.id, x.sets.map((z) => [z.kg, z.v, z.min])]);
  for (let w = 0; w < 30; w++) for (const o of [0, 2, 3, 4]) { const d = add('2026-12-21', w * 7 + o); a.at(d + 'T10:00:00'); b.at(d + 'T10:00:00'); const x = a.G.build(d, 'full'), y = b.G.build(d, 'full'); if (x.steps.some((q) => q.testOnly)) tests++; assert.strictEqual(J(sum(y)), J(sum(x)), d); } assert(tests > 1, 'the test week was met');
  b.at('2026-12-24T10:00:00'); while (b.D.items(4).length) b.D.remove(4, 0); b.D.add(4, 'plank'); for (let w = 0; w < 30; w++) { const d = add('2026-12-24', w * 7); b.at(d + 'T10:00:00'); assert(!b.G.build(d, 'full').steps.some((q) => q.testOnly), 'a day with nothing of the programme has no test'); }
});

t('a weight he lowers after the session of the same day is the one that comes next, before and during it as well', () => {
  const start = () => { const p = phone('2026-12-29T09:00:00', { 'ttc-gym-session-v1': J(EQ) }); p.D.addDay(2); assert.strictEqual(p.D.add(2, 'goblet-bench', { kg: 24 }), ''); return p; }, next = (p) => { p.at('2027-01-05T10:00:00'); p.boot(); return p.G.build('2027-01-05', 'full').steps[0].sets.map((z) => z.kg); };
  let p = start(); doDay(p, '2026-12-29'); p.boot(); assert.strictEqual(p.D.numbers(2, 0, { kg: 16 }), ''); assert.deepStrictEqual(C(next(p)), [16, 16, 16], 'after');
  p = start(); p.at('2026-12-29T16:00:00'); p.G.st.date = '2026-12-29'; let ss = p.G.get('2026-12-29'); ss.steps[0].sets.forEach((z) => { z.done = true; p.G.stamp(ss); }); p.now += 6e4; p.D.numbers(2, 0, { kg: 16 }); p.now += 6e5; ss = p.G.get('2026-12-29'); p.G.finish(ss); assert.strictEqual(p.G.keep(), ''); assert.deepStrictEqual(C(next(p)), [16, 16, 16], 'during, all sets done');
  p = start(); p.D.numbers(2, 0, { kg: 20 }); p.at('2026-12-29T16:00:00'); p.G.st.date = '2026-12-29'; ss = p.G.get('2026-12-29'); p.G.setNum(ss.steps[0], 0, 'kg', 22); ss.steps[0].sets.forEach((z) => { z.done = true; p.G.stamp(ss); }); p.G.finish(ss); p.G.keep(); assert.deepStrictEqual(C(next(p)), [22, 22, 22], 'before: what he did after it wins');
  p = start(); doDay(p, '2026-12-29'); const v = JSON.parse(p.store['gym-plan-mine-v1']); v.days[2].items[0].kg = 30; v.days[2].items[0].kgOn = '2026-12-29'; p.store['gym-plan-mine-v1'] = J(v); assert.deepStrictEqual(C(next(p)), [24, 24, 24], 'a date kept by the version before still reads as it did');
});

t('back to the programme never starts a lift far above what he last did with his own numbers, and says so', () => {
  const p = phone('2026-12-28T09:00:00', { 'ttc-gym-session-v1': J(EQ) }); doDay(p, '2026-12-28', { v: () => 5, left: 3 }); p.at('2027-01-03T10:00:00'); const at = p.D.items(1).findIndex((x) => x.p === 'squat'); const base = p.G.build('2027-01-11', 'full').steps.filter((x) => x.key === 'squat')[0].sets[0].kg; assert(base > 30, base);
  p.D.numbers(1, at, { sets: 3, lo: 5, hi: 8, kg: 25 }); doDay(p, '2027-01-04', { skip: (x) => x.key !== 'x-back-squat' }); p.at('2027-01-05T10:00:00'); assert.strictEqual(p.D.programme(), ''); p.at('2027-01-11T10:00:00'); p.boot(); let x = p.G.build('2027-01-11', 'full').steps.filter((q) => q.key === 'squat')[0]; assert(x.sets.every((z) => z.kg <= 25 && z.f.kg === z.kg), J(x.sets)); assert(/programme says .* kg.*last did 25 kg/i.test(x.must), x.must);
  const heavy = phone('2026-12-28T09:00:00', { 'ttc-gym-session-v1': J(EQ) }); doDay(heavy, '2026-12-28', { v: () => 5, left: 3 }); heavy.at('2027-01-03T10:00:00'); heavy.D.numbers(1, at, { sets: 3, lo: 5, hi: 8, kg: 150 }); doDay(heavy, '2027-01-04', { skip: (q) => q.key !== 'x-back-squat' }); heavy.D.programme(); heavy.at('2027-01-11T10:00:00'); x = heavy.G.build('2027-01-11', 'full').steps.filter((q) => q.key === 'squat')[0]; assert(x.sets[0].kg < 100 && !x.must, 'a heavier one of his own never raises the programme');
});

t('every run he adds himself carries the condition for running, in view', () => {
  const p = phone('2026-12-29T09:00:00', { 'ttc-gym-session-v1': J(EQ) }); p.D.addDay(2); p.D.add(2, 'run-easy'); const o = p.D.addOwn({ name: 'Beach jog', main: 'Cardio', count: 'km', back: 'no', run: 'yes' }); p.D.add(2, o.id); const s = p.D.addOwn({ name: 'Hill sprints', main: 'Cardio', count: 'sec', back: 'no', run: 'yes' }); p.D.add(2, s.id); p.D.add(2, 'walk'); p.D.add(2, 'plank');
  const x = p.G.build('2026-12-29', 'full').steps; [0, 1, 2].forEach((i) => assert(/Back 0 to 2.*If not/.test(x[i].must), x[i].name)); [3, 4].forEach((i) => assert(!x[i].must, x[i].name));
  const sw = p.G.build('2026-12-29', 'swap').steps; assert(!sw.some((q) => /run|jog|sprint/i.test(q.name)), sw.map((q) => q.name).join()); assert.strictEqual(sw.filter((q) => /bike|ride/i.test(q.name)).length, 3);
});

t('two windows: only the one opened or pressed last changes his days; the other is refused, reads again and goes on', () => {
  const a = phone('2026-12-29T09:00:00', { 'ttc-gym-session-v1': J(EQ) }); const b = phone('2026-12-29T09:01:00', a.store); const names = a.D.items(4).map((x) => x.p); assert.strictEqual(b.D.remove(4, 0), ''); const was = J(a.store);
  a.G.st.date = '2026-12-28'; const ss = a.G.get('2026-12-28'); ss.steps[0].sets[0].done = true; [a.D.remove(4, 0), a.D.move(4, 0, 1), a.D.numbers(4, 0, { sets: 2 }), a.D.undo(), a.D.programme(), a.D.addDay(2), a.G.keep(), a.G.setEquip('handle', 9)].forEach((no) => assert(/another window/.test(no), no)); assert.strictEqual(J(a.store), was, 'nothing was written by the old window');
  a.boot(); assert.deepStrictEqual(C(a.D.items(4).map((x) => x.p)), C(names.slice(1)), 'read again: the new list'); assert.strictEqual(a.D.remove(4, 0), ''); assert(/another window/.test(b.D.undo()));
});

t('what he changed can be read back with its date, newest first', () => { const p = phone('2026-12-29T09:00:00'); p.D.addDay(2); p.at('2026-12-30T09:00:00'); p.D.add(2, 'plank'); assert.deepStrictEqual(C(p.D.changes()), [{ date: '2026-12-30', what: 'Added Plank (Tuesday)' }, { date: '2026-12-29', what: 'Added Tuesday' }]); });

// ---- mends after the recheck of 24/12/2026: each failed on the version it checked (450da9b)
// a phone where bench or squat stood far higher in the programme, then was done at 25 with his own numbers, then went back to the programme
function lowered(key) {
  const p = phone('2026-12-28T09:00:00', { 'ttc-gym-session-v1': J(EQ) }); p.D.items(1); p.G.st.date = '2026-12-28'; const ss = p.G.get('2026-12-28'); p.at('2026-12-28T16:00:00'); ss.steps.forEach((x) => { if (x.key !== key) return; x.sets.forEach((z, j) => { p.G.setNum(x, j, 'kg', 60); z.v = 6; z.done = true; p.G.stamp(ss); }); }); p.G.finish(ss); assert.strictEqual(p.G.keep(), '');
  p.at('2027-01-03T10:00:00'); assert.strictEqual(p.D.numbers(1, p.D.items(1).findIndex((x) => x.p === key), { sets: 3, lo: 5, hi: 8, kg: 25 }), ''); doDay(p, '2027-01-04', { skip: (x) => x.key !== 'x-' + p.D.TWIN[key] }); p.at('2027-01-05T10:00:00'); assert.strictEqual(p.D.programme(), ''); p.boot(); return p;
}
const one = (p, d, key, kept) => { p.at(d + 'T10:00:00'); p.boot(); return p.G.build(d, kept || 'full').steps.filter((x) => x.key === key)[0]; }, light = (x, says) => { assert(x.sets.every((z) => !(z.kg > 25)), x.key + ' ' + J(x.sets.map((z) => z.kg))); if (says) assert(/last (did )?25 kg/.test(x.must || ''), x.key + ': says so'); };
t('back to the programme: the light bench of another day, a lighter week or the short version does not bring the heavy weight back', () => {
  let p = lowered('bench'); const day = [1, 3, 4, 5].find((d) => p.D.items(d).some((x) => x.p === 'benchblock')); assert(day); const wd = add('2027-01-04', day - 1); light(one(p, wd, 'benchblock'), 1); doDay(p, wd, { skip: (x) => x.key !== 'benchblock' }); light(one(p, '2027-01-11', 'bench')); light(one(p, add(wd, 7), 'benchblock'));
  doDay(p, '2027-01-11', { skip: (x) => x.key !== 'bench' }); light(one(p, '2027-01-25', 'bench'), 1); light(one(p, add(wd, 21), 'benchblock')); doDay(p, '2027-01-25', { skip: (x) => x.key !== 'bench', v: () => 8, left: 3 }); const x = one(p, '2027-02-01', 'bench'); assert(x.sets[0].kg >= 20 && x.sets[0].kg <= 30 && !x.must, 'from there the programme goes on by itself: ' + x.sets[0].kg);
});
t('back to the programme in a test week: the short version is held down as well', () => {
  for (const key of ['squat', 'bench']) { const p = lowered(key); light(one(p, '2027-01-18', key)); light(one(p, '2027-01-18', key, 'minimum'), 1); p.at('2027-01-18T10:00:00'); p.G.st.date = '2027-01-18'; const ss = p.G.get('2027-01-18'); p.G.setKept(ss, 'minimum'); ss.steps.filter((x) => x.key === key).forEach(light); assert(ss.steps.some((x) => x.key === key)); }
});
t('after 14 days or more without any session every lift starts lower once, the reps at the bottom, with the line and one press; 13 days are no break, nor are days still to come', () => {
  const start = () => { const p = phone('2026-12-28T09:00:00', { 'ttc-gym-session-v1': J(EQ) }); p.D.add(5, 'deadlift', { sets: 2, lo: 5, hi: 8 }); const kg = { squat: 60, bench: 40, pulldown: 30, rdl: 60, incline: 20, carry: 20, hipthrust: 60 }; ['2026-12-28', '2026-12-30', '2026-12-31', '2027-01-01'].forEach((d) => { p.at(d + 'T16:00:00'); p.G.st.date = d; const ss = p.G.get(d); ss.steps.forEach((x) => { x.sets.forEach((z, j) => { if (x.hasKg && (kg[x.key] || x.own)) p.G.setNum(x, j, 'kg', kg[x.key] || 70); if (x.kind === 'lift') p.G.setNum(x, j, 'v', x.range ? x.range[1] : 8); z.done = true; p.G.stamp(ss); p.now += 6e4; }); if (x.leftNow != null) x.leftNow = 3; }); ss.pain = 1; p.G.finish(ss); assert.strictEqual(p.G.keep(), ''); }); return p; };
  const p = start(), at = (d) => { p.at(d + 'T10:00:00'); p.boot(); const o = {}; p.G.build(d, 'full').steps.forEach((x) => { o[x.key] = x; }); return o; }, top = (x) => Math.max(...x.sets.map((z) => +z.kg || 0)), bottom = (x) => x.sets.every((z) => z.test || z.v === (x.range ? x.range[0] : x.lo));
  assert.strictEqual(top(p.G.build('2027-01-25', 'full').steps.find((x) => x.key === 'bench')) >= 40, true, 'days still to come are no break'); let o = at('2027-01-14'); assert(top(o.rdl) >= 60 && !o.rdl.must, '13 days'); o = at('2027-01-15'); assert.strictEqual(top(o['x-deadlift']), 60, '90% of 70 is 63'); assert(/^14 days without a session: it starts at 90% of your last 70 kg\./.test(o['x-deadlift'].must), o['x-deadlift'].must);
  o = at('2027-01-25'); assert.deepStrictEqual([top(o.bench), top(o.hipthrust)], [35, 50]); assert(bottom(o.bench) && bottom(o.deadbug)); doDay(p, '2027-01-25', { v: (x) => (x.unit === 'sec' ? 20 : 8), left: 3 }); o = at('2027-01-28'); assert.deepStrictEqual([top(o.rdl), top(o.incline), top(o.pulldown), top(o.carry)], [50, 15, 27.5, 20], 'the first time back for these lifts, three days after the first session'); assert(bottom(o.rdl) && /one step under your last 20 kg/.test(o.incline.must), o.incline.must); assert(/at your last 20 kg/.test(o.carry.must)); p.G.takeAsked(o.incline); assert(top(o.incline) >= 20);
  doDay(p, '2027-01-28', { v: () => 10, left: 3 }); p.at('2027-01-29T09:00:00'); p.D.numbers(5, p.D.items(5).findIndex((x) => x.x === 'deadlift'), { kg: 70 }); o = at('2027-01-29'); assert.strictEqual(top(o['x-deadlift']), 70, 'a weight he set himself since stays'); o = at('2027-02-01'); assert(top(o.bench) >= 35 && top(o.bench) <= 40 && !o.bench.must, 'then it goes on by itself');
});
t('a test set follows his last test as long as he last did at least 80% of it; after a lighter time it starts there', () => {
  const run = (kg) => { const p = phone('2026-12-21T09:00:00', { 'ttc-gym-session-v1': J(EQ) }); for (let w = 0; w < 4; w++) doDay(p, add('2026-12-21', 7 * w), { v: () => 8, left: 3 }); const d = '2027-01-18', v = JSON.parse(p.store['ttc-gym-session-v1']), e = v.sessions['2027-01-11'].exercises.find((x) => x.key === 'bench'), t0 = v.sessions['2026-12-21'].exercises.find((x) => x.key === 'bench').sets.find((z) => z.test); t0.kg = 50; e.sets.forEach((z) => { z.kg = kg; }); p.store['ttc-gym-session-v1'] = J(v); p.at(d + 'T10:00:00'); p.boot(); return p.G.build(d, 'full').steps.find((x) => x.key === 'bench').sets[0]; };
  assert.deepStrictEqual([run(40).kg, run(35).kg], [55, 35]);
});
t('Easier on my back stays when the day is changed before the first tick, and when the equipment is; what he typed stays too', () => {
  const p = phone('2026-12-28T15:00:00', { 'ttc-gym-session-v1': J(EQ) }), G = p.G, run = (s) => s.steps.some((x) => x.kind === 'run' || x.key === 'squat'); G.st.date = '2026-12-28'; let ss = G.get('2026-12-28'); assert(run(ss)); G.setKept(ss, 'swap'); G.keep(); assert(!run(G.get('2026-12-28'))); p.D.add(1, 'plank'); ss = G.get('2026-12-28'); assert.strictEqual(ss.kept, 'swap'); assert(!run(ss)); assert(ss.steps.some((x) => /plank/i.test(x.name)));
  G.setEquip('cableStep', 5); G.refill(); ss = G.get('2026-12-28'); assert.strictEqual(ss.kept, 'swap'); assert(!run(ss)); p.boot(); p.G.st.date = '2026-12-28'; assert.strictEqual(p.G.get('2026-12-28').kept, 'swap'); assert.strictEqual(J(JSON.parse(p.store['ttc-gym-session-v1']).sessions), '{}');
  const q = phone('2026-12-28T15:00:00', { 'ttc-gym-session-v1': J(EQ) }); q.G.st.date = '2026-12-28'; ss = q.G.get('2026-12-28'); const b = ss.steps.findIndex((x) => x.key === 'bench'); q.G.setNum(ss.steps[b], 0, 'kg', 33); q.G.keep(); q.D.add(1, 'plank'); assert.strictEqual(q.G.get('2026-12-28').steps.find((x) => x.key === 'bench').sets[0].kg, 33);
});
t('one run ticked, then his back hurts: the easy bike after it is in the saved session too', () => {
  const p = phone('2026-12-28T15:00:00', { 'ttc-gym-session-v1': J(EQ) }), G = p.G; G.st.date = '2026-12-28'; let ss = G.get('2026-12-28'); const r = ss.steps.find((x) => x.kind === 'run'); r.sets[0].done = true; G.stamp(ss); G.keep(); G.setKept(ss, 'swap'); G.keep(); const good = (s) => { assert(s.steps.some((x) => x.kind === 'run' && x.sets[0].done)); assert.strictEqual(s.steps.filter((x) => x.runs && x.sets[0].done).length, 1); assert(!s.steps.some((x) => x.kind === 'ride' && !x.runs && x.sets[0].done)); }; ss.steps.find((x) => x.runs).sets[0].done = true; G.stamp(ss); assert.strictEqual(G.keep(), ''); good(ss); const rec = JSON.parse(p.store['ttc-gym-session-v1']).sessions['2026-12-28']; assert.deepStrictEqual([rec.runs.ran[0], rec.cardio.length, rec.cardio[0].min, rec.cardio[0].name], [true, 1, 10, 'Easy bike']); delete p.store['gym-day-v1']; p.boot(); p.G.st.date = '2026-12-28'; good(p.G.get('2026-12-28'));
});
t('a session of days ago entered after he lowered the weight does not bring the old weight back; whether his own exercise is a run is his press, never its name', () => {
  const p = phone('2026-12-29T09:00:00', { 'ttc-gym-session-v1': J(EQ) }); p.D.addDay(2); p.D.add(2, 'goblet-bench', { kg: 24 }); p.at('2026-12-31T09:00:00'); p.D.numbers(2, 0, { kg: 16 }); p.at('2027-01-01T09:00:00'); p.G.st.date = '2026-12-29'; const ss = p.G.get('2026-12-29'); p.G.setNum(ss.steps[0], 0, 'kg', 24); ss.steps[0].sets.forEach((z) => { z.done = true; p.G.stamp(ss); }); p.G.finish(ss); assert.strictEqual(p.G.keep(), ''); p.at('2027-01-05T10:00:00'); p.boot(); assert.deepStrictEqual(C(p.G.build('2027-01-05', 'full').steps[0].sets.map((z) => z.kg)), [16, 16, 16]);
  const q = phone('2026-12-29T09:00:00', { 'ttc-gym-session-v1': J(EQ) }); q.D.addDay(2); [['Treadmill', 'yes'], ['My 5 k', 'yes'], ['Run-the-rack', 'no'], ['5 km walk', 'no']].forEach(([nm, run]) => { q.D.add(2, q.D.addOwn({ name: nm, main: 'Cardio', count: 'km', back: 'no', run }).id); q.now += 5000; }); assert.deepStrictEqual(C(q.G.build('2026-12-29', 'full').steps.map((x) => !!x.must)), [true, true, false, false]);
});
t('What I changed keeps the number it was', () => { const p = phone('2026-12-29T09:00:00'); p.D.addDay(2); p.D.add(2, 'goblet-bench', { kg: 24 }); p.D.numbers(2, 0, { kg: 16 }); assert(/\(Tuesday\), weight was 24 kg$/.test(p.D.last()), p.D.last()); p.D.numbers(2, 0, { sets: 5 }); assert(/, sets was \d+$/.test(p.D.last()), p.D.last()); p.D.times(2, '18:30', 45); assert(/, was 16:00, 60 minutes$/.test(p.D.last()), p.D.last()); });
t('a full phone: the oldest food record put aside gives way before a set of today is refused', () => {
  const p = phone('2026-12-28T15:00:00', { 'ttc-gym-session-v1': J(EQ), 'food-v1-asides': J({ v: 1, list: [1, 2, 3].map((at) => ({ at, raw: 'x'.repeat(9000), brought: [] })) }) }); p.limit = J(p.store).length + 200; const G = p.G; G.st.date = '2026-12-28'; const ss = G.get('2026-12-28'); ss.steps[1].sets.forEach((z, j) => { G.setNum(ss.steps[1], j, 'kg', 40); z.done = true; G.stamp(ss); }); assert.strictEqual(G.keep(), ''); assert(JSON.parse(p.store['ttc-gym-session-v1']).sessions['2026-12-28']); const l = JSON.parse(p.store['food-v1-asides']).list; assert(l.length < 3 && l[l.length - 1].at === 3, 'the newest stays');
});

// ---- found by the judge in runs 2001 to 3500: each failed on 331ede5
const open1 = (d, s) => { const p = phone(d + 'T15:00:00', Object.assign({ 'ttc-gym-session-v1': J(EQ) }, s)); p.G.st.date = d; return p; }, tick1 = (p, ss, x, j) => { const z = x.sets[j || 0]; if (x.hasKg && !(+z.kg > 0)) p.G.setNum(x, j || 0, 'kg', 20); if (!(z.v > 0)) z.v = 8; z.done = true; p.G.stamp(ss); assert.strictEqual(p.G.keep(), ''); }, savedOf = (p, d) => JSON.parse(p.store['ttc-gym-session-v1']).sessions[d].exercises.map((e) => [e.key, e.sets.length]);
t('the gentler squat and the squat of the 20 minutes stay two exercises: a ticked set is saved as the one he did', () => {
  const d = '2027-01-18', p = open1(d), G = p.G; let ss = G.get(d); G.soften(ss, ss.steps.findIndex((x) => x.key === 'squat')); G.setKept(ss, 'minimum'); const x = ss.steps.find((q) => q.key === 'squat'); assert(x, 'the 20 minutes have the squat'); tick1(p, ss, x); assert.deepStrictEqual(savedOf(p, d), [['squat', 1]]); G.setKept(ss, 'full'); assert.strictEqual(G.keep(), ''); assert.deepStrictEqual(savedOf(p, d), [['squat', 1]]);
  const q = open1(d); ss = q.G.get(d); q.G.setKept(ss, 'minimum'); q.G.soften(ss, ss.steps.findIndex((z) => z.key === 'squat')); tick1(q, ss, ss.steps.find((z) => z.key === 'sw-squat')); q.G.setKept(ss, 'full'); assert.strictEqual(q.G.keep(), ''); assert.deepStrictEqual(savedOf(q, d), [['sw-squat', 1]]);
});
t('Dead bug at the top of his day is once in the 20 minutes, and its tick stays when he changes the version', () => {
  const d = '2026-12-28', p = open1(d), G = p.G; while (p.D.items(1).findIndex((x) => x.p === 'deadbug') > 1) assert.strictEqual(p.D.move(1, p.D.items(1).findIndex((x) => x.p === 'deadbug'), -1), ''); const ss = G.get(d); G.setKept(ss, 'minimum'); const l = ss.steps.filter((x) => x.key === 'deadbug'); assert.strictEqual(l.length, 1); tick1(p, ss, l[0]); G.setKept(ss, 'walk'); assert.strictEqual(G.keep(), ''); assert.deepStrictEqual(savedOf(p, d), [['deadbug', 1]]);
});
t('a set added after only the test set is ticked gets the ordinary weight, not the weight of the test', () => {
  const d = '2027-01-18', p = open1(d), G = p.G, ss = G.get(d), x = ss.steps.find((q) => q.key === 'bench'); assert(x.sets[0].test); G.setNum(x, 0, 'kg', 60); tick1(p, ss, x); G.setKept(ss, 'walk'); const y = ss.steps.find((q) => q.key === 'bench'); assert.strictEqual(y.sets.length, 1); G.addSet(y); assert.strictEqual(+y.sets[1].kg, 45); assert(!y.sets[1].test);
});
t('a full phone: other days kept open give way before a tick or a version of today is refused', () => {
  const p = open1('2026-12-28'); ['2026-12-28', '2026-12-30', '2026-12-31'].forEach((d) => { p.at(d + 'T16:00:00'); p.G.st.date = d; const ss = p.G.get(d); tick1(p, ss, ss.steps[0]); }); const d = '2027-01-01'; p.at(d + 'T16:00:00'); p.boot(); p.G.st.date = d; p.limit = J(p.store).length + 40; const ss = p.G.get(d); p.G.setKept(ss, 'minimum'); assert.strictEqual(p.G.keep(), ''); p.boot(); p.G.st.date = d; assert.strictEqual(p.G.get(d).kept, 'minimum');
});
t('a full phone with no food record left aside: the sets of today are saved, and the days kept open give way', () => {
  const p = open1('2026-12-28'); ['2026-12-28', '2026-12-30', '2026-12-31'].forEach((d) => { p.at(d + 'T16:00:00'); p.G.st.date = d; const ss = p.G.get(d); tick1(p, ss, ss.steps[0]); }); const d = '2027-01-01'; p.at(d + 'T16:00:00'); p.boot(); p.G.st.date = d; const ss = p.G.get(d); p.G.keep(); p.limit = J(p.store).length + 40; const x = ss.steps.find((q) => q.kind === 'lift'); x.sets.forEach((z, j) => tick1(p, ss, x, j)); assert.strictEqual(savedOf(p, d)[0][1], x.sets.length); assert.strictEqual(Object.keys(JSON.parse(p.store['ttc-gym-session-v1']).sessions).length, 4);
});
t('a full phone: "Not kept" is said only when something of his is lost, and the saved ticks and version open again', () => {
  const d = '2027-01-01', p = open1(d); let ss = p.G.get(d); tick1(p, ss, ss.steps[0]); p.G.setKept(ss, 'swap'); assert.strictEqual(p.G.keep(), ''); const small = Object.assign({}, p.store); delete small['gym-day-v1']; p.limit = J(small).length + 1500; p.G.setKept(ss, 'full'); assert.strictEqual(p.G.keep(), ''); ss.pain = 2; p.G.finish(ss); assert.strictEqual(p.G.keep(), '', 'the session is saved, so nothing is lost'); p.boot(); p.G.st.date = d; ss = p.G.get(d); assert.deepStrictEqual([ss.kept, ss.pain, p.G.counts(ss).done, !!ss.end], ['full', 2, 1, true]);
  const q = open1(d); ss = q.G.get(d); q.G.keep(); const x = ss.steps.find((z) => z.hasKg); q.limit = J(q.store).length - 1000; q.G.setNum(x, 0, 'kg', 33); assert(/storage is full/.test(q.G.keep()), 'a typed weight that cannot be kept is said');
});
t('the 20 minutes ticked, the app opened again from the saved session, then the whole session: every ticked set stands there once (run 6771)', () => {
  const d = '2027-01-18'; for (const key of ['squat', 'bench']) { const p = open1(d); let ss = p.G.get(d); p.G.setKept(ss, 'minimum'); const x = ss.steps.find((q) => q.key === key); x.sets.forEach((z, j) => tick1(p, ss, x, j)); const was = savedOf(p, d); assert.deepStrictEqual(was, [[key, 2]]);
    delete p.store['gym-day-v1']; p.boot(); p.G.st.date = d; ss = p.G.get(d); assert.strictEqual(ss.kept, 'minimum'); for (const v of ['full', 'minimum', 'swap', 'full']) { p.G.setKept(ss, v); assert.strictEqual(p.G.keep(), ''); assert.deepStrictEqual(savedOf(p, d), was, key + ' ' + v); } }
});
t('runs and the easy bike ticked on a day that then leaves his plan: opened again and finished again, both stay in the saved session (run 10667)', () => {
  const d = '2027-04-20', p = open1(d), rec = () => { const r = JSON.parse(p.store['ttc-gym-session-v1']).sessions[d]; return [r.runs.done || J(r.runs.ran), r.runs.swap, r.runs.secs, r.cardio.map((c) => c.after)]; }; assert.strictEqual(p.D.copyDay(1, 2), ''); p.boot(); p.G.st.date = d; let ss = p.G.get(d);
  const run = ss.steps.find((x) => x.kind === 'run'); assert(run, 'the copied day has the runs'); run.sets.forEach((z) => { z.sec = 10; z.done = true; }); assert.strictEqual(p.G.keep(), ''); p.G.setKept(ss, 'swap'); const bike = ss.steps.find((x) => x.runs); assert(bike); bike.sets[0].done = true; assert.strictEqual(p.G.keep(), ''); const was = rec(); assert.deepStrictEqual([was[0], was[1], was[3]], [true, '', ['runs']]);
  assert.strictEqual(p.D.programme(), ''); for (let i = 0; i < 2; i++) { delete p.store['gym-day-v1']; p.boot(); p.G.st.date = d; ss = p.G.get(d); ss.pain = i; ss.tight = 'no'; p.G.finish(ss); assert.strictEqual(p.G.keep(), ''); assert.deepStrictEqual(rec(), was, 'finished again, ' + (i + 1)); }
  ss.steps.find((x) => x.runs).sets[0].done = false; assert.strictEqual(p.G.keep(), ''); assert.deepStrictEqual(rec(), was.slice(0, 3).concat([[]]), 'the bike taken back, the runs stay');
});
console.log(n + ' passed' + (fails.length ? '\nFAILED ' + fails.length + '\n' + fails.join('\n') : '')); process.exit(fails.length ? 1 : 0);
