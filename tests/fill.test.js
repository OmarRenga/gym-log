// Node test of the pre-fill (gym-fill.js) against the programme's section 13. Run: node tests/fill.test.js
// The numbers below follow the shape of the practice session of 17/12/2026 (they are the programme's own starting numbers); no personal record is kept in this repository.
'use strict';
const assert = require('assert'), path = require('path');
global.window = {}; const T = require('../gym-plan.js'), P = window.GYM_PLAN, F = require('../gym-fill.js');
let n = 0; const ok = (name, fn) => { try { fn(); n++; console.log('ok   ' + name); } catch (e) { console.log('FAIL ' + name + ': ' + e.message); process.exitCode = 1; } };
const ex = (name, kg, reps, left) => ({ name, sets: reps.map((r) => ({ kg, reps: r, left })) });
const sess = (date, week, exercises, extra) => Object.assign({ id: 'session-' + date, date, week, kept: 'full', exercises, cardio: [] }, extra || {});
const get = (r, key) => r.items.filter((i) => i.key === key)[0];
const kgs = (it) => it.sets.map((z) => z.kg), reps = (it) => it.sets.map((z) => z.reps !== '' ? z.reps : z.sec);

const exI = (name, kg, reps, implement) => Object.assign(ex(name, kg, reps), { implement });
const practice = [sess('2026-12-17', 0, [ex('Cable lat pulldown (or cable row)', 30, [10, 10, 10]), exI('Rear-foot-elevated split squat, slam ball or dumbbell', 12, [10, 10, 10], 'ball'), ex('Romanian deadlift from the rack', 60, [10, 10, 10]), exI('Incline dumbbell press', 25, [6, 6, 6], 'db'), { name: 'One-kettlebell carry', sets: [{ kg: 20, sec: '' }] }], { practice: true })];

ok('Friday before week 1 opens with every field filled', () => {
  const r = F.build(T, P, practice, '2026-12-18', { week: 0 });
  assert(r.practice && r.week === 1);
  r.items.forEach((i) => { i.sets.forEach((z) => { assert(z.reps !== '' || z.sec !== '', i.name + ' has empty reps'); if (i.type !== 'bw' && i.type !== 'bridge') assert(z.kg !== '', i.name + ' has no weight'); }); });
  assert.deepStrictEqual(kgs(get(r, 'pulldownblock')), [30, 30], 'the block follows the same week\'s pulldown');
  assert.deepStrictEqual(kgs(get(r, 'goblet')), [12, 12]); assert.deepStrictEqual(reps(get(r, 'goblet')), [8, 8]); assert.strictEqual(get(r, 'goblet').implement, 'ball');
  const c = r.cardio[0]; assert(c.min > 0 && c.hr[0] > 0 && c.hr[1] > c.hr[0], 'the ride has minutes and a heart-rate range');
});
ok('Thursday week 1: the starting numbers of 17/12/2026 exactly (13.5), no step, no extra rep', () => {
  const r = F.build(T, P, practice, '2026-12-24', { week: 1 });
  assert.deepStrictEqual(reps(get(r, 'rdl')), [10, 10, 10]); assert.deepStrictEqual(kgs(get(r, 'rdl')), [60, 60, 60]);
  assert.deepStrictEqual(reps(get(r, 'pulldown')), [10, 10, 10]); assert.deepStrictEqual(kgs(get(r, 'pulldown')), [30, 30, 30]);
  assert.deepStrictEqual(kgs(get(r, 'incline')), [25, 25, 25]); assert.deepStrictEqual(reps(get(r, 'incline')), [6, 6, 6]);
  assert.deepStrictEqual(kgs(get(r, 'split')), [12, 12, 12]); assert.deepStrictEqual(reps(get(r, 'split')), [10, 10, 10]);
  assert.deepStrictEqual(kgs(get(r, 'carry')), [20, 20]); assert.deepStrictEqual(reps(get(r, 'carry')), [30, 30]);
  assert(get(r, 'pullup').testOnly, 'week 1 Thursday starts with the pull-up test set'); assert.strictEqual(get(r, 'pullup').sets[0].reps, '');
});
ok('13.5 rule 1: every set at the top with enough reps left adds the step', () => {
  const h = [sess('2026-12-24', 1, [ex('Romanian deadlift from the rack', 60, [10, 10, 10], 4)])];
  const r = F.build(T, P, h, '2026-12-31', { week: 2 }); assert.deepStrictEqual(kgs(get(r, 'rdl')), [65, 65, 65]); assert.deepStrictEqual(reps(get(r, 'rdl')), [6, 6, 6]);
});
ok('13.5 rule 2: not at the top, same weight, last reps plus one', () => {
  const h = [sess('2026-12-24', 1, [ex('Romanian deadlift from the rack', 60, [8, 7, 7], 3)])];
  const r = F.build(T, P, h, '2026-12-31', { week: 2 }); assert.deepStrictEqual(kgs(get(r, 'rdl')), [60, 60, 60]); assert.deepStrictEqual(reps(get(r, 'rdl')), [9, 8, 8]);
});
ok('13.5 rule 3: weeks 1 to 3, clearly too light, adds the step although the top was not reached', () => {
  const h = [sess('2026-12-24', 1, [ex('Romanian deadlift from the rack', 60, [8, 8, 8], 6)])];
  const r = F.build(T, P, h, '2026-12-31', { week: 2 }); assert.deepStrictEqual(kgs(get(r, 'rdl')), [65, 65, 65]);
});
ok('13.5 rule 4: bench under 50 kg needs two sessions in a row at the top', () => {
  const one = [sess('2026-12-21', 1, [ex('Bench press', 40, [10, 10, 10], 3)])], two = [sess('2026-12-14', 1, [ex('Bench press', 40, [10, 10, 10], 4)]), sess('2026-12-28', 2, [ex('Bench press', 40, [10, 10, 10], 3)])];
  assert.deepStrictEqual(kgs(get(F.build(T, P, one, '2026-12-28', { week: 2 }), 'bench')), [40, 40, 40]);
  assert.deepStrictEqual(kgs(get(F.build(T, P, two, '2027-01-04', { week: 3 }), 'bench')), [45, 45, 45]);
});
ok('13.5 rule 5: a set below the bottom two sessions in a row takes 5 kg off', () => {
  const h = [sess('2026-12-31', 2, [ex('Back squat', 60, [5, 6, 6], 2)]), sess('2027-01-07', 3, [ex('Back squat', 60, [5, 5, 5], 2)])];
  const r = F.build(T, P, h, '2027-01-11', { week: 4 }); // week 4 is lighter: unchanged, one set fewer
  assert.deepStrictEqual(kgs(get(r, 'squat')), [60, 60]);
  const r2 = F.build(T, P, h, '2027-01-18', { week: 6 }); // normal week
  assert.deepStrictEqual(kgs(get(r2, 'squat')), [55, 55, 55]); assert.deepStrictEqual(reps(get(r2, 'squat')), [6, 6, 6]);
});
ok('Lighter week keeps the weight and drops a set', () => {
  const h = [sess('2027-01-04', 3, [exI('Incline dumbbell press', 30, [9, 8, 8], 'db')].map((e) => { e.sets.forEach((z) => { z.left = 2; }); return e; }))];
  const r = F.build(T, P, h, '2027-01-14', { week: 4 }); const it = get(r, 'incline'); assert.strictEqual(it.sets.length, 2); assert.deepStrictEqual(kgs(it), [30, 30]);
});
ok('Dumbbell rule: every set at 15 with reps left adds 5 kg per dumbbell and restarts at 6; short of 15 the weight stays and reps climb', () => {
  const top = [sess('2026-12-24', 1, [exI('Incline dumbbell press', 25, [15, 15, 15], 'db')].map((e) => { e.sets.forEach((z) => { z.left = 4; }); return e; }))];
  const r = F.build(T, P, top, '2026-12-31', { week: 2 }), it = get(r, 'incline'); assert.deepStrictEqual(kgs(it), [30, 30, 30]); assert.deepStrictEqual(reps(it), [6, 6, 6]); assert.strictEqual(it.implement, 'db');
  const mid = [sess('2026-12-24', 1, [exI('Incline dumbbell press', 25, [8, 7, 7], 'db')].map((e) => { e.sets.forEach((z) => { z.left = 3; }); return e; }))];
  const r2 = get(F.build(T, P, mid, '2026-12-31', { week: 2 }), 'incline'); assert.deepStrictEqual(kgs(r2), [25, 25, 25]); assert.deepStrictEqual(reps(r2), [9, 8, 8]);
  const top15NoLeft = [sess('2026-12-24', 1, [exI('Incline dumbbell press', 25, [15, 15, 15], 'db')])];
  assert.deepStrictEqual(kgs(get(F.build(T, P, top15NoLeft, '2026-12-31', { week: 2 }), 'incline')), [25, 25, 25], 'reps left not logged: no step');
});
ok('Dumbbell rule: a set below 6 in two sessions in a row takes one dumbbell step (5 kg each) off; the floor is a note, not a number', () => {
  const h = [sess('2026-12-24', 1, [exI('Incline dumbbell press', 30, [5, 6, 6], 'db')]), sess('2026-12-31', 2, [exI('Incline dumbbell press', 30, [5, 5, 5], 'db')])];
  const it = get(F.build(T, P, h, '2027-01-07', { week: 3 }), 'incline'); assert.deepStrictEqual(kgs(it), [25, 25, 25]); assert.deepStrictEqual(reps(it), [6, 6, 6]); assert(it.notes.some((x) => /handle/.test(x)));
});
ok('Split squat: slam ball up to 15 per leg, then one dumbbell (weight left for him, 8 reps), then +5 kg a step', () => {
  const ball = (d, w, r, left) => sess(d, w, [exI('Rear-foot-elevated split squat, slam ball or dumbbell', 12, r, 'ball')].map((e) => { e.sets.forEach((z) => { z.left = left; }); return e; }));
  const mid = get(F.build(T, P, [ball('2026-12-24', 1, [11, 10, 10], 3)], '2026-12-31', { week: 2 }), 'split'); assert.deepStrictEqual(kgs(mid), [12, 12, 12]); assert.deepStrictEqual(reps(mid), [12, 11, 11]); assert.strictEqual(mid.implement, 'ball');
  const up = get(F.build(T, P, [ball('2026-12-24', 1, [15, 15, 15], 4)], '2026-12-31', { week: 2 }), 'split'); assert.deepStrictEqual(kgs(up), ['', '', '']); assert.deepStrictEqual(reps(up), [8, 8, 8]); assert.strictEqual(up.implement, 'db');
  const db = sess('2026-12-31', 2, [exI('Rear-foot-elevated split squat, slam ball or dumbbell', 14, [15, 15, 15], 'db')].map((e) => { e.sets.forEach((z) => { z.left = 3; }); return e; }));
  const nx = get(F.build(T, P, [db], '2027-01-07', { week: 3 }), 'split'); assert.deepStrictEqual(kgs(nx), [19, 19, 19]); assert.deepStrictEqual(reps(nx), [8, 8, 8]);
});
ok('Test week Monday: set 1 is the test (5 reps, weight blank in week 1), then 2 sets of 8', () => {
  const r = F.build(T, P, [], '2026-12-21', { week: 1 }), sq = get(r, 'squat');
  assert.strictEqual(sq.sets.length, 3); assert.strictEqual(sq.sets[0].test, true); assert.strictEqual(sq.sets[0].reps, 5); assert.strictEqual(sq.sets[0].kg, ''); assert.deepStrictEqual([sq.sets[1].reps, sq.sets[2].reps], [8, 8]);
});
ok('Test week 5: suggestion is the last test plus 5, back-off at 80% rounded down to 5', () => {
  const h = [sess('2026-12-21', 1, [{ name: 'Back squat', sets: [{ kg: 60, reps: 5, test: true }, { kg: 45, reps: 8, left: 3 }, { kg: 45, reps: 8, left: 3 }] }])];
  const sq = get(F.build(T, P, h, '2027-01-18', { week: 5 }), 'squat'); assert.strictEqual(sq.sets[0].kg, 65); assert.strictEqual(sq.sets[1].kg, 50);
});
ok('Swap and 20-minute sessions carry the old numbers forward with no step', () => {
  const h = [sess('2026-12-24', 1, [ex('Romanian deadlift from the rack', 60, [10, 10, 10], 4)]), sess('2026-12-31', 2, [], { kept: 'swap' })];
  assert.deepStrictEqual(kgs(get(F.build(T, P, h, '2027-01-07', { week: 3 }), 'rdl')), [60, 60, 60]);
});
ok('Runs: weeks 1 to 5 by the table, then the next step only after a full, tightness-free session', () => {
  assert.strictEqual(F.build(T, P, [], '2026-12-21', { week: 1 }).run.step, 'E1');
  assert.strictEqual(F.build(T, P, [], '2027-01-18', { week: 5 }).run.step, 'E2');
  assert.strictEqual(F.build(T, P, [], '2026-12-28', { week: 2 }).run.step, 'S1');
  const done = (d, w, st, tight, full) => sess(d, w, [], { runs: { step: st, runs: 5, shoes: ['shoes'], tight, swap: '', done: full } });
  assert.strictEqual(F.build(T, P, [done('2026-12-28', 2, 'S1', 'no', true)], '2027-01-04', { week: 3 }).run.step, 'S2');
  assert.strictEqual(F.build(T, P, [done('2026-12-28', 2, 'S1', 'yes', true)], '2027-01-04', { week: 3 }).run.step, 'S1');
  assert.strictEqual(F.build(T, P, [done('2026-12-28', 2, 'S1', '', true)], '2027-01-04', { week: 3 }).run.step, 'S1', 'tightness not logged counts as yes');
  assert.strictEqual(F.build(T, P, [done('2026-12-28', 2, 'S2', 'no', true)], '2027-02-15', { week: 7 }).run.step, 'S1', '14 days or more: one step below, never below S1');
});
ok('Monday week 6 is a sprint step after two completed S steps', () => {
  const done = (d, w, st) => sess(d, w, [], { runs: { step: st, runs: 5, shoes: ['shoes'], tight: 'no', swap: '', done: true } });
  const r = F.build(T, P, [done('2026-12-28', 2, 'S1'), done('2027-01-04', 3, 'S2'), done('2027-01-11', 4, 'E2'), done('2027-01-18', 5, 'E2')], '2027-01-25', { week: 6 }); assert.strictEqual(r.run.step, 'S3'); assert.strictEqual(r.run.dist, '30 m');
});
ok('Carry goes up 5 seconds, then the two-hand carry at 26 kg; pull-ups at the top add the 6 kg bell', () => {
  const h = [sess('2026-12-24', 1, [{ name: 'One-kettlebell carry', sets: [{ kg: 20, sec: 30 }, { kg: 20, sec: 30 }] }])];
  const r2 = F.build(T, P, h, '2026-12-31', { week: 2 }); assert.deepStrictEqual(reps(get(r2, 'carry')), [35, 35]);
  const h2 = [sess('2026-12-24', 1, [{ name: 'One-kettlebell carry', sets: [{ kg: 20, sec: 45 }, { kg: 20, sec: 45 }] }])];
  const r3 = F.build(T, P, h2, '2027-01-07', { week: 3 }); assert.deepStrictEqual(kgs(get(r3, 'carry')), [26, 26]); assert.deepStrictEqual(reps(get(r3, 'carry')), [30, 30]);
  const h3 = [sess('2026-12-21', 1, [{ name: 'Pull-up', sets: [10, 10, 10].map((r) => ({ kg: 0, reps: r })) }])];
  const r4 = F.build(T, P, h3, '2026-12-28', { week: 2 }); assert.deepStrictEqual(kgs(get(r4, 'pullup')), [6, 6, 6]); assert.deepStrictEqual(reps(get(r4, 'pullup')), [5, 5, 5]);
});
ok('Practice records never feed the step rules, and a record without reps left makes no step', () => {
  const p = [sess('2026-12-17', 0, [exI('Incline dumbbell press', 25, [15, 15, 15], 'db')].map((e) => { e.sets.forEach((z) => { z.left = 5; }); return e; }), { practice: true })];
  assert.deepStrictEqual(kgs(get(F.build(T, P, p, '2026-12-24', { week: 1 }), 'incline')), [25, 25, 25]);
});
ok('Every plan day builds without an unsupported exercise', () => {
  ['2026-12-21', '2026-12-23', '2026-12-24', '2026-12-25', '2027-01-04', '2027-01-06', '2027-01-07', '2027-01-08'].forEach((d) => { const r = F.build(T, P, [], d, { week: T.weekOf(null, d) }); assert(r, d); r.items.forEach((i) => assert(!i.unsupported, d + ' ' + i.name)); });
});
console.log(n + ' passed' + (process.exitCode ? ', some FAILED' : ''));
