'use strict';
// Food: every worked example of the design (section 6), then the cases that break such sums. Made-up figures only. `node tools/tests/food-rules.js` prints each.
const path = require('path'), dir = path.join(__dirname, '..', 'food');
const R = require(path.join(dir, 'food-rules.js')), X = require(path.join(dir, 'food-examples.js')), F = require(path.join(dir, 'foods.json')).foods, M = require(path.join(dir, 'meals.json'));
const main = require.main === module, show = main && !process.env.FOOD_TZ, bad = []; let n = 0;
const is = function (name, got, want) { n++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad.push(name + ': got ' + JSON.stringify(got) + ', wanted ' + JSON.stringify(want)); if (show) console.log((ok ? 'ok   ' : 'FAIL ') + name); };
// every sum with a date in it must give the same answer wherever the phone is: the whole file runs once in each of these places
if (process.env.FOOD_TZ) process.env.TZ = process.env.FOOD_TZ;
const throws = function (f) { try { f(); return ''; } catch (e) { return e.message; } };
const at = function (y, m, d, h, mi) { return new Date(y, m - 1, d, h, mi || 0).getTime(); };
const b = R.book(F, M.pots), meal = function (id, fig, o) { return Object.assign({ id: id, name: id, fig: Object.assign(R.portion({}, 0), { gap: {} }, fig) }, o); };

const ex = X.examples(R, F, M); ex.forEach(function (x) { is(x.n + ' ' + x.name, x.got, x.want); });
is('every part of section 6 has an example', ['6.1', '6.2', '6.3', '6.4', '6.5', '6.6', '6.7', '6.8', '6.9', '6.10'].filter(function (s) { return !ex.some(function (x) { return x.n === s; }); }), []);
is('"Check the figures" says all is right', X.check(R, F, M), 'All sums right');
{ const broken = Object.assign({}, R, { eatBy: function (t) { return t; } }); is('"Check the figures" names the sum that is wrong', /^Not right: Cooked Sunday/.test(X.check(broken, F, M)), true); }
is('"Check the figures" says so when the food list is damaged', /could not be checked/.test(X.check(R, {}, M)), true);

// what he types
is('numbers as he types them', ['200', ' 1,500 ', '1.5', '1,5', '0,125', '٢٥٠', '١٫٥', '1,234,567', '', 'abc', '-5', '1.2.3', '12a', null, 0].map(R.num), [200, 1500, 1.5, 1.5, 0.125, 250, 1.5, 1234567, null, null, null, null, null, null, 0]);
is('numbers as he reads them', [R.fmt(2450), R.fmt(1617.5), R.fmt(0.04), R.fmt(1234567)], ['2,450', '1,617.5', '0', '1,234,567']);

// ranges
{ const me = { kg: 70, cm: 170, years: 30 }, a = R.ranges(me), less = R.ranges({ kg: 60, cm: 170, years: 31 }, a), more = R.ranges({ kg: 80, cm: 170, years: 30 }, a), up = R.ranges(me, null, 100);
  is('he loses 10 kg: no edge of any range goes down', ['p', 'kcal', 'f', 'c'].map(function (k) { return less[k]; }), ['p', 'kcal', 'f', 'c'].map(function (k) { return a[k]; }));
  is('he gains 10 kg: the ranges go up', [more.p, more.kcal[0] > a.kcal[0]], [[110, 160], true]);
  is('raise the range by 100', up.kcal, [2350, 2750]);
  is('he lost 4 or 6 kg and presses "Raise by 100": both edges go up by 100 from what he had', [66, 64].map(function (kg) { return R.ranges({ kg: kg, cm: 170, years: 30 }, a, 100).kcal; }), [[2350, 2750], [2350, 2750]]);
  is('the raise stays, and is not added again by itself', R.ranges({ kg: 64, cm: 170, years: 30 }, R.ranges({ kg: 64, cm: 170, years: 30 }, a, 100)).kcal, [2350, 2750]);
  is('the low edge is never under 85% of the need, 45 to 140 kg', (function () { for (let kg = 45; kg <= 140; kg++) for (let y = 18; y <= 80; y++) { const r = R.ranges({ kg: kg, cm: 170, years: y }); if (r.kcal[0] < 0.85 * r.need || r.kcal[0] >= r.kcal[1]) return [kg, y]; } return 'never'; })(), 'never');
  is('age the day before and on his birthday', [R.ageOn('1996-05-10', '2026-05-09'), R.ageOn('1996-05-10', '2026-05-10')], [29, 30]); }

// the day
is('a meal at 03:00 counts for the night before, 07:00 starts the day', [at(2027, 1, 5, 3), at(2027, 1, 5, 6, 59), at(2027, 1, 5, 7), at(2027, 1, 1, 2)].map(function (t) { return R.dayOf(t); }), ['2027-01-04', '2027-01-04', '2027-01-05', '2026-12-31']);
is('the days around the clock change of 30/04/2027 are all there, once', [0, 1, 2, 3].map(function (i) { return R.shift('2027-04-29', i); }).concat(R.dayOf(at(2027, 4, 30, 8)), R.dayOf(at(2027, 4, 30, 6))), ['2027-04-29', '2027-04-30', '2027-05-01', '2027-05-02', '2027-04-30', '2027-04-29']);
{ let log = []; const m = meal('tray', { g: 450, kcal: 600, p: 68.6 }); log = R.press(log, m, at(2027, 1, 5, 13)); log = R.press(log, meal('ful', { kcal: 500, p: 30 }), at(2027, 1, 5, 20)); const before = JSON.stringify(log);
  m.fig.kcal = 9999; is('weighing a meal again never changes what he ate', JSON.stringify(log), before);
  is('half', R.day(R.resize(log, 1, 0.5), '2027-01-05').fig.kcal, 800); is('undo', R.day(R.undo(log, 1), '2027-01-05').fig.kcal, 500);
  const again = R.press(R.undo(log, 2), m, at(2027, 1, 5, 21)); is('after an undo no two presses share a number', new Set(again.map(function (e) { return e.n; })).size, again.length);
  is('the log he had is not changed by press, half or undo', JSON.stringify(log), before);
  is('pressed at 03:00 with a day that starts at 05:00', R.press([], m, at(2027, 1, 6, 6), { start: 5 })[0].day, '2027-01-06'); }

// the week
{ const three = function (log, d, fig, o) { for (let i = 0; i < 3; i++) log = R.press(log, meal('m' + i, fig, o), at(2027, 1, d, 9 + 4 * i)); return log; };
  let two = three(three([], 4, { kcal: 700, mg: 10 }), 5, { kcal: 700, mg: 10 }); is('two full days: nothing is called short', [R.week(two, '2027-01-11').enough, R.week(two, '2027-01-11').short], [false, []]);
  let l = three(two, 6, { kcal: 700, mg: 10 }); is('three full days: the three lowest only', R.week(l, '2027-01-11').short.length, 3);
  is('today is not counted while it is being eaten', R.week(three(l, 11, { kcal: 700, mg: 900 }), '2027-01-11').full, 3);
  is('days older than seven are out', R.week(l, '2027-01-13').full, 1);
  let g = []; [4, 5, 6].forEach(function (d) { g = three(g, d, { kcal: 700, mg: 200, gap: { fol: 700 } }); }); const w = R.week(g, '2027-01-11'); is('a nutrient his foods have no figure for is "not known", never short', [w.unknown, w.short.indexOf('fol')], [['fol'], -1]);
  let f = R.press([], meal('salmon', { kcal: 500 }, { fish: 'oily' }), at(2027, 1, 9, 20)); f = R.press(f, meal('bolti', { kcal: 500 }, { fish: 'fish' }), at(2027, 1, 11, 20)); is('fish this week: two, one oily', [R.week(f, '2027-01-11').fish, R.week(f, '2027-01-11').oily], [2, 1]);
  is('exactly 80% is not short', (function () { let q = []; [4, 5, 6].forEach(function (d) { q = three(q, d, { kcal: 700, mg: 280 / 3 }); }); return R.week(q, '2027-01-11', { daily: { mg: 350 } }).short; })(), []); }

// eat next
{ const now = at(2027, 1, 4, 13), base = { eaten: { p: 0, kcal: 0 }, pressed: 0, usual: 3, aim: 120, middle: 2450, short: [], now: now }, go = function (ms, o, k) { return R.eatNext(ms, Object.assign({}, base, o), k); };
  const a = meal('a', { p: 40, kcal: 800 }), c = meal('c', { p: 40, kcal: 800 }), snack = meal('snack', { p: 10, kcal: 90 });
  is('"not again" and hidden meals never show', go([meal('x', { p: 40, kcal: 800 }, { taste: 'no' }), meal('y', { p: 40, kcal: 800 }, { hidden: true }), a]).map(function (x) { return x.meal.id; }), ['a']);
  is('a tie goes to the one eaten longest ago, never eaten first', [go([a, c], { last: { a: now - 5e8, c: now - 9e8 } })[0].meal.id, go([a, c], { last: { a: now - 5e8 } })[0].meal.id], ['c', 'a'].map(function (x, i) { return i ? 'c' : x; }));
  is('a small snack does not win', go([snack, a])[0].meal.id, 'a');
  is('all eaten and over: it still answers with real numbers', go([a, c, snack], { eaten: { p: 200, kcal: 4000 }, pressed: 5 }).every(function (x) { return isFinite(x.points.total) && x.points.protein === 40; }), true);
  is('the day nearly full, one meal left: the energy it looks for is never under 300', [R.points(meal('s', { p: 1, kcal: 300 }), Object.assign({}, base, { eaten: { p: 0, kcal: 2400 }, pressed: 2 })).energy, R.points(meal('s', { p: 1, kcal: 300 }), Object.assign({}, base, { eaten: { p: 0, kcal: 3000 }, pressed: 2 })).energy], [25, 25]);
  is('eaten 19 hours ago costs 30 points, 21 hours ago none', [19, 21].map(function (h) { return R.points(a, Object.assign({}, base, { last: { a: now - h * 3600000 } })).repeat; }), [-30, 0]);
  is('before training: 5 points for 20 g of protein, none if fried', [meal('q', { p: 20, kcal: 1 }), meal('q', { p: 19, kcal: 1 }), meal('q', { p: 40, kcal: 1 }, { fried: true })].map(function (m) { return R.points(m, Object.assign({}, base, { training: true })).training; }), [5, 0, 0]);
  is('the training line: Monday from 12:00 to 15:00, not Tuesday', [at(2027, 1, 4, 11, 59), at(2027, 1, 4, 12), at(2027, 1, 4, 14, 59), at(2027, 1, 4, 15), at(2027, 1, 5, 13)].map(function (t) { return R.trainingSoon(t, [1, 3, 4, 5]); }), [false, true, true, false, false]);
  is('first day, 26 starter meals: three answers', go(M.meals.map(function (m) { return meal(m.id, b.figures(m.parts)); })).length, 3); }

// am I changing
{ const M4 = function (l) { return l.map(function (x) { return { date: x[0], waist: x[1], kg: x[2] }; }); }, good = [['2027-01-04', 86, 70], ['2027-01-11', 86, 70], ['2027-02-01', 84, 70], ['2027-02-08', 84, 70]];
  is('no lifts: waist and weight are enough', R.changing(M4(good), []).line, 'Working. Change nothing.');
  is('waist down but lifts down, weight steady: no clear change', R.changing(M4(good), [{ then: 100, now: 90 }]).line, 'No clear change yet.');
  is('no waist typed, weight falling fast: he is still told to eat more', R.changing(M4(good.map(function (x, i) { return [x[0], 0, i < 2 ? 70 : 68]; })), []).line, 'Losing too fast. Eat more.');
  is('a missed Monday: the pace is still a week\'s', R.round(R.changing(M4([['2027-01-04', 86, 70], ['2027-01-11', 86, 70], ['2027-02-08', 86, 69.3], ['2027-02-15', 86, 69.3]]), []).pace, 2), -0.2);
  is('typed on a Tuesday instead', R.changing(M4([['2027-01-05', 86, 70], ['2027-01-11', 86, 70], ['2027-02-01', 84, 70], ['2027-02-09', 84, 70]]), []).id, 'working');
  is('four Mondays in a row are not four weeks apart', R.changing(M4([['2027-01-04', 86, 70], ['2027-01-11', 86, 70], ['2027-01-18', 84, 70], ['2027-01-25', 84, 70]]), []).id, 'none');
  is('a fall of exactly 0.5% a week is not too fast', R.changing(M4([['2027-01-04', 86, 100], ['2027-01-11', 86, 100], ['2027-02-01', 84, 98], ['2027-02-08', 84, 98]]), []).id, 'working');
  is('one more rep on the lifts is up, one less is down', [R.liftsWay([{ then: R.best(60, 8), now: R.best(60, 9) }]), R.liftsWay([{ then: R.best(60, 9), now: R.best(60, 8) }]), R.liftsWay([{ then: 0, now: 50 }])], ['up', 'down', '']);
  is('no line tells him to eat less, and only "too fast" has a button', [Object.keys(R.LINES).filter(function (k) { return /eat less|lower|reduce|cut/i.test(R.LINES[k]); }), R.changing(M4(good), []).raise], [[], 0]); }

// pots and the food list
is('a food that is not in the list stops the sum', throws(function () { b.figures([['nothing', 100]]); }), 'No food called "nothing" in the list');
is('a pot made of itself stops the sum', /made of itself/.test(throws(function () { R.book(F, [{ id: 'p', en: 'P', cooked: 100, parts: [['p', 50]] }]).figures([['p', 10]]); })), true);
is('a pot with no cooked weight stops the sum', throws(function () { R.potPer100({ kcal: 1 }, 0); }), 'A pot needs its cooked weight');
is('his own food from a label: what is not on it is a gap, not nothing', (function () { const f = R.book(F, [], { bar: { en: 'Bar', usual: 60, per100: { p: 30, kcal: 350, c: 35, f: 10 } } }).figures([['bar', 60], ['egg-boiled', 50]]); return [R.round(f.p, 1), R.round(f.gap.mg), f.mg > 0]; })(), [24.3, 210, true]);
is('a label with a line left out is asked for, and cannot be added up', [R.foodCheck({ p: 50, kcal: 900 }).ask, R.foodCheck({ p: 1, c: 1, f: 1 }).must, R.foodCheck({ p: 0, c: 0, f: 0, kcal: 0 }), throws(function () { R.book(F, [], { bar: { en: 'Bar', per100: { p: 1, c: 1, f: 1 } } }).figures([['bar', 50]]); })], ['Type the carbs, fat from the label. Put 0 if it says none.', true, null, '"Bar" has no figure for energy']);
is('names say the state once', ['rice-cooked', 'rice-raw', 'tuna-water', 'chicken-breast', 'egg-boiled', 'milk'].map(function (id) { return R.fullName(F[id]); }), ['Egyptian rice, cooked', 'Egyptian rice, raw', 'Tuna in water, drained, canned', 'Chicken breast, grilled', 'Egg, boiled', 'Milk, full fat']);

// too heavy
{ const missed = []; M.meals.forEach(function (m) { const usual = {}; m.parts.forEach(function (x) { usual[x[0]] = x[1]; }); m.parts.forEach(function (x, i) { [10, 0.1].forEach(function (by) { const p = m.parts.map(function (y, j) { return [y[0], j === i ? y[1] * by : y[1]]; }); if (!R.mealChecks(p, b, usual).length) missed.push(m.id + ' ' + x[0] + ' x' + by); }); }); });
  is('any part of any of the 26 meals typed ten times too heavy or too light is caught', missed, []);
  is('none of the 26 meals is asked about as it stands', M.meals.filter(function (m) { return R.mealChecks(m.parts, b).length; }).map(function (m) { return m.id; }), []);
  is('none of the ready pots is asked about as it stands', M.pots.filter(function (p) { return R.potCheck(b.figures(p.parts).g, p.cooked) || R.potParts(p.parts, b).length || R.foodCheck(b.per100(p.id)); }).map(function (p) { return p.id; }), []);
  is('a new meal, with nothing known from before: any food of the list at ten times its portion is caught', Object.keys(F).filter(function (id) { return !R.mealChecks([[id, F[id].usual * 10]], b).length; }), []);
  const ten = function (p, i) { return p.parts.map(function (y, j) { return [y[0], j === i ? y[1] * 10 : y[1]]; }); }, slip = [], late = [];
  const real = function (x) { return b.get(x[0]).usual >= 5; };                                                  // salt and spices weigh nothing in the figures
  M.pots.forEach(function (p) { p.parts.forEach(function (x, i) { const q = ten(p, i); if (!R.potChecks(q, p.cooked, b, p).length) late.push(p.id + ' ' + x[0]); if (real(x) && !R.potChecks(q, p.cooked, b).length && Math.abs(R.potPer100(b.figures(q), p.cooked).kcal / b.per100(p.id).kcal - 1) > 0.25) slip.push(p.id + ' ' + x[0]); }); });
  is('a pot he has made before: any part ten times too heavy is caught', late, []);
  const tray = M.pots[0]; is('the tray he made before, with 300 g of ghee added: asked about its energy; as it was: nothing asked', [R.potChecks(tray.parts.concat([['ghee', 300]]), 1900, b, tray).map(function (c) { return c.ask; }), R.potChecks(tray.parts, 1600, b, tray)], [['Last time 133 kcal in 100 g, now 254. Which one is right?'], []]);
  is('a new pot: a part ten times too heavy that moves the energy by a quarter is caught, but for these known ones', slip, ['pot-taameya sesame', 'pot-salad onion', 'pot-garlic garlic', 'pot-koshari chickpeas-dry', 'pot-hawawshi ghee']);
  is('what he had last time is used before the ordinary portion', [R.mealChecks([['rice-cooked', 800]], b).length, R.mealChecks([['rice-cooked', 1000]], b, { 'rice-cooked': 400 }).length], [0, 0]); }

// shopping
{ const get = function (list, food) { let r = null; list.forEach(function (s) { s.rows.forEach(function (x) { if (x.food === food) r = x; }); }); return r; }, parts = function (id) { return M.meals.find(function (m) { return m.id === id; }).parts; };
  is('a tray, and chicken for 2: exactly 1,000 and 400 g', get(R.shop([{ parts: parts('tray') }, { parts: parts('chicken-rice'), times: 2 }], b), 'chicken-breast-raw').grams, 1400);
  is('two plates of the same tray are still one tray', get(R.shop([{ parts: parts('tray'), times: 2 }], b), 'chicken-breast-raw').grams, 1000);
  is('four plates of 450 g need a second tray of 1,600 g', get(R.shop([{ parts: parts('tray'), times: 4 }], b), 'chicken-breast-raw').grams, 2000);
  is('eggs and loaves by the piece', [get(R.shop([{ parts: parts('omelette') }, { parts: parts('ful-egg-bread'), times: 3 }], b), 'egg-raw').line, get(R.shop([{ parts: parts('ful-egg-bread'), times: 3 }], b), 'bread-baladi').line], ['Eggs 6', 'Baladi bread 3']);
  is('oil is left out, unless it is running out', [get(R.shop([{ parts: parts('tray') }], b), 'oil-olive'), get(R.shop([], b, [{ food: 'oil-olive' }]), 'oil-olive').line], [null, 'Olive oil']);
  is('he can take a food off "always at home", or put one on', [!!get(R.shop([{ parts: parts('tray') }], b, [], { 'oil-olive': false }), 'oil-olive'), get(R.shop([{ parts: parts('tray') }], b, [], { tomato: true }), 'tomato')], [true, null]);
  is('the list to send, in English and Arabic, by section', R.shopText(R.shop([{ parts: [['chicken-breast-raw', 1400], ['milk', 250]] }], b)), 'Meat and fish\nChicken breast 1.4 kg - صدور فراخ ١٫٤ كجم\n\nDairy and eggs\nMilk, full fat 250 g - لبن كامل الدسم ٢٥٠ جم');
  is('whatever is cooked from raw is bought raw: every food of the list', Object.keys(F).filter(function (id) { return R.shop([{ parts: [[id, 100]] }], b).some(function (s) { return s.rows.some(function (r) { return F[r.food].state === 'cooked' && !F[r.food].ready; }); }); }), []);
  is('a little egg is still one egg', get(R.shop([{ parts: [['egg-raw', 1]] }], b), 'egg-raw').line, 'Eggs 1'); }
if (!process.env.FOOD_TZ) ['UTC', 'America/New_York', 'Pacific/Auckland', 'Africa/Cairo'].forEach(function (z) {
  let said; try { said = require('child_process').execFileSync(process.execPath, [__filename], { encoding: 'utf8', windowsHide: true, env: Object.assign({}, process.env, { FOOD_TZ: z }) }).trim().split('\n').pop(); } catch (e) { said = String(e.stdout || e.message).trim().split('\n').slice(0, 3).join(' | ').slice(0, 400); }
  is('the same in ' + z, /^all \d+ passed, clock \d/.test(said) ? 'all passed' : said, 'all passed'); if (show) console.log('     ' + said); });

if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
if (main) console.log('all ' + n + ' passed, clock ' + new Date(Date.UTC(2027, 0, 1, 12)).getHours() + ':00 when it is 12:00 in London');
