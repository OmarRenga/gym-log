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
  const up5 = get(F.build(T, P, [ball('2026-12-24', 1, [15, 15, 15], 4)], '2026-12-31', { week: 2, handle: 5, dbMax: 50, cableStep: 2.5 }), 'split'); assert.deepStrictEqual(kgs(up5), [15, 15, 15]); assert.strictEqual(up5.implement, 'db');   // 18/12/2026: his handle 5 kg, so the first dumbbell level is 5 + 10 = 15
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
// ---- Gaps settled 17/12/2026 (programme 13.5): added in the design pass
const SQ = 'Rear-foot-elevated split squat, slam ball or dumbbell', withLeft = (e, l) => { e.sets.forEach((z) => { z.left = l; }); return e; };
ok('Gaps 1: first-time reps are the bottoms of the ranges (dead bug 8, side plank 30 s, bridge 12, Wednesday bench 8, Friday pulldown 8), as a rule not a stand-in', () => {
  const found = {}; ['2026-12-21', '2026-12-23', '2026-12-24', '2026-12-25'].forEach((d) => { const r = F.build(T, P, [], d, { week: 1 }); r.items.forEach((i) => { found[i.key] = found[i.key] || i; }); assert(!r.gaps.includes('first-time reps'), d + ' still names first-time reps as a gap'); });
  assert.deepStrictEqual(reps(found.deadbug).slice(0, 1), [8]); assert.strictEqual(found.sideplank.sets[0].sec, 30); assert.deepStrictEqual(reps(found.bridge).slice(0, 1), [12]);
  const wed = F.build(T, P, [sess('2026-12-21', 1, [ex('Bench press', 40, [8, 8, 8], 4)])], '2026-12-23', { week: 1 }), bb = get(wed, 'benchblock'); assert.deepStrictEqual(kgs(bb), [40, 40]); assert.deepStrictEqual(reps(bb), [8, 8]);
  const fri = F.build(T, P, [sess('2026-12-24', 1, [ex('Cable lat pulldown (or cable row)', 35, [10, 10, 10], 4)])], '2026-12-25', { week: 1 }), pb = get(fri, 'pulldownblock'); assert.deepStrictEqual(reps(pb), [8, 8]); assert.deepStrictEqual(kgs(pb), [35, 35]);
});
ok('Gaps 2: slam-ball level has no early step; below the bottom twice keeps 12 kg and restarts at 8', () => {
  const ball = (d, w, r, l) => sess(d, w, [withLeft(exI(SQ, 12, r, 'ball'), l)]);
  const early = get(F.build(T, P, [ball('2026-12-24', 1, [12, 12, 12], 8)], '2026-12-31', { week: 2 }), 'split'); assert.strictEqual(early.implement, 'ball'); assert.deepStrictEqual(kgs(early), [12, 12, 12]);   // far too light, weeks 1 to 3: no early step on the ball
  const lowTwice = get(F.build(T, P, [ball('2026-12-24', 1, [6, 7, 7], 3), ball('2026-12-31', 2, [7, 6, 6], 3)], '2027-01-07', { week: 3 }), 'split');
  assert.strictEqual(lowTwice.implement, 'ball'); assert.deepStrictEqual(kgs(lowTwice), [12, 12, 12]); assert.deepStrictEqual(reps(lowTwice), [8, 8, 8]);
});
ok('Gaps 2: on the dumbbell level below the bottom twice steps down 5 kg; from the first dumbbell level it goes back to the ball at 15', () => {
  const db = (d, w, kg, r) => sess(d, w, [withLeft(exI(SQ, kg, r, 'db'), 3)]);
  const down = get(F.build(T, P, [db('2026-12-24', 1, 24, [7, 7, 7]), db('2026-12-31', 2, 24, [6, 7, 7])], '2027-01-07', { week: 3, handle: 4 }), 'split'); assert.deepStrictEqual(kgs(down), [19, 19, 19]); assert.strictEqual(down.implement, 'db'); assert.deepStrictEqual(reps(down), [8, 8, 8]);
  const first = [db('2026-12-24', 1, 14, [7, 7, 7]), db('2026-12-31', 2, 14, [6, 7, 7])];   // 14 kg was the first dumbbell level (no handle set: the first dumbbell weight he logged)
  const back = get(F.build(T, P, first, '2027-01-07', { week: 3 }), 'split'); assert.strictEqual(back.implement, 'ball'); assert.deepStrictEqual(kgs(back), [12, 12, 12]); assert.deepStrictEqual(reps(back), [15, 15, 15]);
  const back2 = get(F.build(T, P, first, '2027-01-07', { week: 3, handle: 4 }), 'split'); assert.strictEqual(back2.implement, 'ball');   // handle 4 + 10 = 14
  const stepDown = get(F.build(T, P, [db('2026-12-24', 1, 19, [7, 7, 7]), db('2026-12-31', 2, 19, [6, 7, 7])], '2027-01-07', { week: 3, handle: 4 }), 'split'); assert.deepStrictEqual(kgs(stepDown), [14, 14, 14]); assert.strictEqual(stepDown.implement, 'db');
});
ok('Gaps 3: a step is never blocked until the maximum is known; once it is, the weight holds at the maximum', () => {
  const inc = (d, w, kg) => sess(d, w, [withLeft(exI('Incline dumbbell press', kg, [15, 15, 15], 'db'), 3)]);
  const open = F.build(T, P, [inc('2026-12-31', 2, 40)], '2027-01-07', { week: 3 }); assert.deepStrictEqual(kgs(get(open, 'incline')), [45, 45, 45]); assert(!open.gaps.includes('dumbbell maximum'));
  const held = F.build(T, P, [inc('2026-12-31', 2, 40)], '2027-01-07', { week: 3, dbMax: 40 }); assert.deepStrictEqual(kgs(get(held, 'incline')), [40, 40, 40]); assert(held.gaps.includes('dumbbell maximum'));
  const ok45 = F.build(T, P, [inc('2026-12-31', 2, 40)], '2027-01-07', { week: 3, dbMax: 45 }); assert.deepStrictEqual(kgs(get(ok45, 'incline')), [45, 45, 45]);
  const ballTop = sess('2026-12-24', 1, [withLeft(exI(SQ, 12, [15, 15, 15], 'ball'), 4)]); const first = get(F.build(T, P, [ballTop], '2026-12-31', { week: 2, handle: 4 }), 'split'); assert.deepStrictEqual(kgs(first), [14, 14, 14]);   // handle + 10 kg, no blank when the handle is known
});
ok('Gaps 4: a cable lift pre-fills last time\'s weight and offers a notch button; the notch size is blank until he sets it', () => {
  const pd = (d, w) => sess(d, w, [withLeft(ex('Cable lat pulldown (or cable row)', 30, [12, 12, 12]), 5)]);
  const r = F.build(T, P, [pd('2026-12-24', 1)], '2027-01-07', { week: 3 }), it = get(r, 'pulldown'); assert.deepStrictEqual(kgs(it), [30, 30, 30]); assert.deepStrictEqual(it.notch, { dir: 1, step: null }); assert(r.gaps.includes('cable notch'));
  const r2 = F.build(T, P, [pd('2026-12-24', 1)], '2027-01-07', { week: 3, cableStep: 2.5 }), it2 = get(r2, 'pulldown'); assert.strictEqual(it2.notch.step, 2.5); assert(!r2.gaps.includes('cable notch')); assert.deepStrictEqual(kgs(it2), [30, 30, 30]);
  assert.strictEqual(get(F.build(T, P, [], '2026-12-24', { week: 1 }), 'pulldown').notch, undefined);
});
ok('Gaps 5: ride kilometres are no target: blank for the first ride, the last ride of the same kind as a reading after', () => {
  const first = F.build(T, P, [], '2026-12-23', { week: 1 }).cardio[0]; assert.strictEqual(first.km, ''); assert.strictEqual(first.lastKm, null);
  const h = [sess('2026-12-16', 0, [], { cardio: [{ kind: 'easy', km: 21.5, min: 60 }, { kind: 'intervals', km: 18, min: 40 }] })];
  const w = F.build(T, P, h, '2026-12-23', { week: 1 }).cardio[0]; assert.strictEqual(w.km, ''); assert.strictEqual(w.lastKm, 21.5, 'same kind only');
  assert(!F.build(T, P, h, '2026-12-23', { week: 1 }).gaps.includes('ride kilometres'));
});
ok('no "not yet checked by you" label, even for a programme part marked unchecked (Omar, 23/12/2026)', () => {
  const un = JSON.parse(JSON.stringify(P)); un.plan.run.verified = false; un.plan.run.footVerified = false;
  const s = T.sessionOf({ days: [1, 3, 4, 5], weekOne: '2026-12-21' }, un, '2026-12-21');
  assert.deepStrictEqual([s.run.note, s.run.footNote, s.runNote, T.RUN_NOTE, T.FOOT_NOTE, T.PAIN_NOTE], ['', '', '', '', '', 'Running shoes until a full week with no foot, calf or Achilles pain']);
});
console.log(n + ' passed' + (process.exitCode ? ', some FAILED' : ''));
