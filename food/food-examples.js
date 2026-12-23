/* Every worked example of the Food design (23/12/2026), section 6, on made-up figures. Used twice: by tools/tests/food-rules.js on the PC, and by "Check the figures" on the phone.
   examples(R, foods, meals) gives [{ n: section, name, got, want }]; check(...) gives the sentence he reads. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.FoodExamples = factory();
})(this, function () {
  'use strict';
  function examples(R, foods, meals) {
    var out = [], r1 = function (v) { return R.round(v, 1); }, add = function (n, name, got, want) { out.push({ n: n, name: name, got: got, want: want }); };
    var b = R.book(foods, meals.pots), fig = function (o) { return R.portion(Object.assign({ g: 0 }, R.portion({}, 0), o), 1); }, noGap = function (o) { var f = fig(o); f.gap = {}; return f; };
    var at = function (d, h, m) { return new Date(2027, 0, d, h, m || 0).getTime(); };                          // January 2027: the 4th is a Monday

    // 6.1 ranges: 70 kg, 170 cm, 30 years
    var r = R.ranges({ kg: 70, cm: 170, years: 30 });
    add('6.1', 'Protein 100 to 140 g, aim 120', [r.p, r.aim], [[100, 140], 120]);
    add('6.1', 'Resting energy 1,617.5', r.rest, 1617.5);
    add('6.1', 'Need 2,507', R.round(r.need), 2507);
    add('6.1', 'Energy 2,250 to 2,650, middle 2,450', [r.kcal, r.middle], [[2250, 2650], 2450]);
    add('6.1', 'Floor 2,150, a gap of 376', [r.floor, R.round(r.gap)], [2150, 376]);
    add('6.1', 'Fat 55 to 95 g, carbs 275 to 370 g', [r.f, r.c], [[55, 95], [275, 370]]);

    // 6.2 the pot, 6.3 portions
    var tray = meals.pots.filter(function (p) { return p.id === 'pot-tray'; })[0], raw = b.figures(tray.parts), plate = b.figures([['pot-tray', 450]]);
    add('6.2', 'Chicken and potato tray: 244 g of protein in the pot, 15.25 in 100 g', [R.round(raw.p), R.round(R.potPer100(raw, 1600).p, 2)], [244, 15.25]);
    add('6.2', 'A plate of 450 g: 68.6 g protein, 600 kcal, 140 mg magnesium, 5.7 g fibre', [r1(plate.p), Math.round(plate.kcal / 5) * 5, R.round(plate.mg), r1(plate.fib)], [68.6, 600, 140, 5.7]);
    add('6.3', 'Half and one and a half', [R.portion({ g: 400, p: 30, kcal: 600 }, 0.5).kcal, R.portion({ g: 400, p: 30, kcal: 600 }, 1.5).kcal], [300, 900]);

    // 6.4 and 6.6: seven days of magnesium, seen from the day after
    add('6.4', 'No meal, one, two, three of three', [0, 1, 2, 3].map(function (n) { return R.dayState(n, 3); }), ['not recorded', 'partly recorded', 'partly recorded', 'full']);
    var log = []; [[300, 3], [260, 3], [90, 1], [250, 3], [0, 0], [270, 3], [150, 2]].forEach(function (d, i) { for (var k = 0; k < d[1]; k++) log = R.press(log, { id: 'm' + k, name: 'Meal', fig: noGap({ kcal: 700, mg: d[0] / d[1], fib: 20 }) }, at(4 + i, 9 + 4 * k)); });
    var w = R.week(log, '2027-01-11', { usual: 3, daily: { mg: 350, fib: 25 } });
    add('6.6', 'Magnesium: four full days, average 270 of 350, 77%, short', [w.full, R.round(w.rows[0].average), R.round(w.rows[0].part * 100), w.short], [4, 270, 77, ['mg']]);

    // 6.5 eat next
    var now = at(5, 20), state = { eaten: { p: 45, kcal: 900 }, pressed: 1, usual: 3, aim: 120, middle: 2450, short: ['mg', 'fib'], now: now, last: { ful: now - 10 * 3600000 } };
    var next = R.eatNext([{ id: 'ful', taste: 'fine', fig: fig({ p: 36, kcal: 620, mg: 150, fib: 15 }) }, { id: 'koshari', taste: 'love', fig: fig({ p: 22, kcal: 750, mg: 110, fib: 14 }) }, { id: 'tray', taste: 'love', fig: fig({ p: 68.6, kcal: 600, mg: 140, fib: 5.7 }) }], state);
    add('6.5', 'Eat next: tray 92, koshari 83, ful 56', next.map(function (x) { return x.meal.id + ' ' + R.round(x.points.total); }), ['tray 92', 'koshari 83', 'ful 56']);
    add('6.5', 'What the points are made of', next.map(function (x) { var q = x.points; return [r1(q.protein), r1(q.energy), r1(q.short), q.taste, q.repeat]; }), [[40, 19.4, 17.6, 15, 0], [23.5, 24.2, 20, 15, 0], [38.4, 20, 20, 8, -30]]);

    // 6.7 am I changing: the four Mondays, then each row
    var mon = function (a, c, d, e) { return [['2027-01-04', a], ['2027-01-11', c], ['2027-02-01', d], ['2027-02-08', e]].map(function (x) { return { date: x[0], waist: x[1][0], kg: x[1][1] }; }); };
    var ch = R.changing(mon([86, 70.4], [86, 70.2], [84.5, 69.9], [84, 69.7]), [{ then: R.best(60, 8), now: R.best(65, 8) }]);
    add('6.7', 'Best set 60 x 8 is 76, 65 x 8 is 82.3', [r1(R.best(60, 8)), r1(R.best(65, 8))], [76, 82.3]);
    add('6.7', 'Waist down 1.75, weight -0.18% a week, lifts up: working', [ch.waist, R.round(ch.pace, 2), ch.lifts, ch.line], [-1.75, -0.18, 'up', 'Working. Change nothing.']);
    var row = function (waist, kg, lift) { var c = R.changing(mon([86, 70], [86, 70], [86 + waist, 70 + kg], [86 + waist, 70 + kg]), [{ then: 100, now: 100 + lift }]); return [c.line, c.raise]; };
    add('6.7', 'Falls more than 0.5% a week: too fast, raise by 100', row(-2, -1.5, 5), ['Losing too fast. Eat more.', 100]);
    add('6.7', 'Falls at all while lifts drop: too fast', row(0, -0.2, -5), ['Losing too fast. Eat more.', 100]);
    add('6.7', 'Waist same, weight steady, lifts up', row(0, 0, 5), ['Stronger, waist steady. Give it four more weeks.', 0]);
    add('6.7', 'Waist up, weight up', row(1, 1, 0), ['Waist is up. Stay inside your range.', 0]);
    add('6.7', 'Anything else', row(0, 0, 0), ['No clear change yet.', 0]);
    add('6.7', 'Fewer than four Mondays', R.changing(mon([86, 70], [86, 70], [84, 70], [84, 70]).slice(1), []).line, 'No clear change yet.');

    // 6.8 eat by: the 3rd is a Sunday
    add('6.8', 'Cooked Sunday 20:00: Tuesday 20:00, with rice Monday 20:00', [R.eatBy(at(3, 20)), R.eatBy(at(3, 20), true)], [at(5, 20), at(4, 20)]);

    // 6.9 shopping
    var meal = function (id) { return meals.meals.filter(function (m) { return m.id === id; })[0].parts; }, list = R.shop([{ parts: meal('tray') }, { parts: meal('chicken-rice'), times: 2 }], b), all = [].concat.apply([], list.map(function (s) { return s.rows.map(function (x) { return x.line; }); }));
    add('6.9', 'A tray, and chicken, rice, salad for 2: chicken breast 1.4 kg, no oil', [all.indexOf('Chicken breast 1.4 kg') >= 0, all.some(function (l) { return /oil/i.test(l); })], [true, false]);

    // 6.10 can this be true
    var rice = R.partCheck('Rice', 2000, 200), beef = R.foodCheck({ p: 25.7, f: 7.7, c: 0, kcal: 289 });
    add('6.10', 'Rice ten times too heavy', [rice.ask, rice.buttons], ['Rice 2,000 g? You usually have 200.', ['200', 'Yes, 2,000']]);
    add('6.10', 'Beef that does not add up: 172 by the sum, 289 written, 40% off', [beef.ask, beef.why, R.round(beef.by * 100)], ['These don\'t add up. Check the label', '172.1 kcal by the sum, 289 written', 40]);
    add('6.10', 'More than 102 g in 100 g, and more than 902 kcal', [R.foodCheck({ p: 50, f: 3, c: 50, kcal: 427 }).kind, R.foodCheck({ p: 0, f: 100, c: 0, kcal: 903 }).kind], ['heavy', 'energy']);
    add('6.10', 'A pot lighter than 40% or heavier than what went in', [!!R.potCheck(1000, 399), !!R.potCheck(1000, 400), !!R.potCheck(1000, 1000), !!R.potCheck(1000, 1001)], [true, false, false, true]);
    add('6.10', 'A plate over 1,500 g, 2,000 kcal or 120 g of protein', [[1501, 0, 0], [0, 2001, 0], [0, 0, 121], [1500, 2000, 120]].map(function (x) { return !!R.plateCheck({ g: x[0], kcal: x[1], p: x[2] }); }), [true, true, true, false]);
    add('6.10', 'Weighed again: more than double, under half', [[801, 1200], [199, 300], [800, 1200], [200, 300]].map(function (x) { return !!R.againCheck({ g: 400, kcal: 600 }, { g: x[0], kcal: x[1] }); }), [true, true, false, false]);
    var one = R.press([], { id: 'tray', name: 'Tray', fig: fig({ kcal: 600 }) }, at(5, 13)); add('6.10', 'The same meal inside 20 minutes', [!!R.twiceCheck(one, 'tray', at(5, 13, 19)), !!R.twiceCheck(one, 'tray', at(5, 13, 20)), !!R.twiceCheck(one, 'ful', at(5, 13, 1))], [true, false, false]);
    add('6.10', 'A day over 6,000 kcal', [R.dayCheck('2027-01-05', 6001).ask, R.dayCheck('2027-01-05', 6000)], ['Something is doubled on Tuesday', null]);
    add('6.10', 'Body weight more than 3 kg from last Monday', [!!R.weightCheck(73.1, 70), !!R.weightCheck(73, 70), !!R.weightCheck(66.9, 70)], [true, false, true]);
    return out;
  }
  function same(x) { return JSON.stringify(x.got) === JSON.stringify(x.want); }
  function check(R, foods, meals) {
    var bad; try { bad = examples(R, foods, meals).filter(function (x) { return !same(x); }); } catch (e) { return 'The sums could not be checked: ' + e.message; }
    return bad.length ? 'Not right: ' + bad.map(function (x) { return x.name; }).join('. ') : 'All sums right';
  }
  return { examples: examples, same: same, check: check };
});
