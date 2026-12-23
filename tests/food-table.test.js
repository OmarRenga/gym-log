'use strict';
// Food: the food table and the starter meals. The 17 rows are typed here from the approved design (section 5), so a changed table fails. `node tools/tests/food-table.js` prints each.
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', 'food');
const R = require(path.join(dir, 'food-rules.js')), T = JSON.parse(fs.readFileSync(path.join(dir, 'foods.json'), 'utf8')), M = JSON.parse(fs.readFileSync(path.join(dir, 'meals.json'), 'utf8')), F = T.foods, ids = Object.keys(F);
const show = require.main === module, bad = []; let n = 0;
const is = function (name, got, want) { n++; const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad.push(name + ': got ' + JSON.stringify(got) + ', wanted ' + JSON.stringify(want)); if (show) console.log((ok ? 'ok   ' : 'FAIL ') + name); };
const odd = function (f) { return ids.filter(function (id) { return f(F[id], id); }); };

// number, protein, energy, state
const ROWS = { 'ful-boiled': [173753, 7.6, 110, 'cooked'], 'ful-canned': [173754, 5.5, 71, 'canned'], molokhia: [168420, 3.7, 37, 'cooked'], okra: [169261, 1.9, 22, 'cooked'], mullet: [175124, 24.8, 150, 'cooked'], tilapia: [175177, 26.2, 128, 'cooked'], 'pigeon-raw': [171079, 17.5, 142, 'raw'], 'lentils-boiled': [172421, 9, 116, 'cooked'], 'lentils-dry': [172420, 24.6, 352, 'dry'],
  'rice-raw': [168931, 6.5, 358, 'raw'], 'chicken-breast-raw': [171077, 22.5, 120, 'raw'], 'potato-raw': [170026, 2.1, 77, 'raw'], 'egg-raw': [171287, 12.6, 143, 'raw'], 'bread-baladi': [174916, 9.8, 262, 'as bought'], 'yoghurt-greek': [170894, 10.2, 59, 'as bought'], 'tuna-water': [171986, 25.5, 116, 'canned'], feta: [173420, 14.2, 265, 'as bought'] };
is('the design has 17 rows', Object.keys(ROWS).length, 17);
Object.keys(ROWS).forEach(function (id) { const f = F[id] || { per100: [] }; is('row: ' + id, [f.fdc, Math.round(f.per100[0] * 10 + 1e-9) / 10, Math.round(f.per100[1]), f.state], ROWS[id]); });

is('the page and the table name the figures in the same order', T.keys, R.KEYS);
is('every food has its number in the public table', odd(function (f) { return !(Number.isInteger(f.fdc) && f.fdc > 167000 && f.fdc < 176000); }), []);
is('no number is used twice', odd(function (f, id) { return ids.some(function (o) { return o !== id && F[o].fdc === f.fdc; }); }), []);
is('every food says raw, dry, cooked, canned or as bought', odd(function (f) { return ['raw', 'dry', 'cooked', 'canned', 'as bought'].indexOf(f.state) < 0; }), []);
is('every food has an English and an Arabic name, a shop section and an ordinary portion', odd(function (f) { return !f.en || !/[\u0600-\u06FF]/.test(f.ar) || !R.SECTIONS.some(function (s) { return s[0] === f.section; }) || !(f.usual > 0); }), []);
is('no two foods read the same on the page', odd(function (f, id) { return ids.some(function (o) { return o !== id && R.fullName(F[o]) === R.fullName(f); }); }), []);
is('every food passes "can this be true"', odd(function (f) { return R.foodCheck(R.per100(f)); }), []);
is('every figure is there, but vitamin D', odd(function (f) { return f.per100.length !== R.KEYS.length || f.per100.some(function (v, i) { return R.KEYS[i] !== 'vd' && !(typeof v === 'number' && v >= 0); }); }), []);
is('a figure taken from another line of the table says which', odd(function (f) { return !!f.fill !== !!(f.filled && f.filled.length); }), []);
is('a cooked grain or bean is bought dry by its energy, within a tenth', odd(function (f) { const d = f.buy && F[f.buy[0]]; return d && (d.state === 'dry' || /rice/i.test(d.en)) && Math.abs(f.buy[1] / (f.per100[1] / d.per100[1]) - 1) > 0.1; }), []);
is('no food whose name says vitamins were added in America', odd(function (f) { return /(?<!un)enriched|fortified|with added vitamin A/i.test(f.table); }), []);
is('a cooked food is bought raw, or is marked as sold ready', odd(function (f) { return f.state === 'cooked' && !f.buy && !f.ready; }), []);
is('the state is the one the public table gives', odd(function (f) { const hot = /(?<!un)cooked|roasted|grilled|braised|stewed|boiled|baked|simmered|fried|sauteed/i.test(f.table); return f.state === 'cooked' ? !hot : f.state === 'raw' || f.state === 'dry' ? hot : f.state === 'canned' && !/canned/i.test(f.table); }), []);
is('cooked meat and fish are bought heavier than they are eaten', odd(function (f) { return f.buy && f.section === 'meat' && !(f.buy[1] > 1 && f.buy[1] < 1.6); }), []);
is('the file says where the figures come from', /USDA FoodData Central/.test(T.source), true);
is('small enough for a phone: under 64 KB', fs.statSync(path.join(dir, 'foods.json')).size < 65536, true);

// the 26 meals, word for word from the design: name, who, all grams
const MEALS = ['Ful, egg, bread|cook|200 50 90 5', 'Ful and salad|cook|250 80 80 90 5', 'Eggs and brown bread|cook|150 70', 'Cheese omelette|cook|150 30 5', 'Oats, milk, banana|cook|60 250 110', 'Yoghurt and oats|cook|250 40', 'Areesh, cucumber, bread|cook|200 100 90', 'Taameya sandwich|order|90 90 40 15', 'Baked beans on toast|cook|200 70', 'Chicken and potato tray T|cook|450', 'Chicken, rice, salad|cook|160 200 150', 'Chicken thigh and vegetables T|cook|180 250 10', 'Tuna pasta T|cook|120 220 120 5',
  'Tuna sandwich|cook|120 70 50', 'Bolti and rice|family|180 200 150', 'Bouri and salad|family|180 200 90', 'Salmon and sweet potato T|cook|150 250', 'Beef mince pasta T|cook|150 220 120', 'Kofta tray T|family|170 200 100', 'Koshari|order|150 100 100 50 80 15', 'Lentil soup and bread T|family|200 50 90 5', 'Molokhia, chicken, rice|family|200 150 200', 'Bamia with beef and rice T|family|200 120 200', 'Mahshi|family|350', 'Grilled chicken and rice|order|220 200 100', 'Chicken shawerma|order|120 90 20'];
is('the 26 starter meals are the design\'s, in its order and grams', M.meals.map(function (m) { return m.name + (m.tray ? ' T' : '') + '|' + m.who + '|' + m.parts.map(function (x) { return x[1]; }).join(' '); }), MEALS);
is('no meal and no pot is there twice', new Set(M.meals.map(function (m) { return m.id; }).concat(M.pots.map(function (p) { return p.id; }))).size, M.meals.length + M.pots.length);
const b = R.book(F, M.pots), all = M.meals.concat(M.pots).filter(function (m) { try { const f = b.figures(m.parts); return !(f.kcal > 0 && f.p > 0); } catch (e) { return true; } });
is('every part of every meal and pot is in the food list', all.map(function (m) { return m.id; }), []);
is('no meal has an unknown figure but vitamin D', M.meals.filter(function (m) { return Object.keys(b.figures(m.parts).gap).some(function (k) { return k !== 'vd'; }); }).map(function (m) { return m.id; }), []);
is('what lacks in the public table is made as a pot', ['Koshari, mixed', 'Ful medames with oil and lemon', 'Taameya', 'Mahshi', 'Hawawshi', 'Fattah with meat', 'Feteer'].filter(function (x) { return !M.pots.some(function (p) { return p.en === x; }); }), []);
is('what stands in for a missing food says so', ['bread-baladi', 'areesh', 'roumy', 'basterma'].filter(function (id) { return !F[id].as; }), []);

if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
if (show) console.log('all ' + n + ' passed');
