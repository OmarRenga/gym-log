// Headless browser test of the phone app (never port 5179; the test server takes a free port). Run: node tests/page.test.js
// Needs puppeteer-core and Chrome: PUPPETEER_DIR (a node_modules folder holding puppeteer-core) and CHROME may be set; the defaults are this PC's.
// The seed below has the shape and the programme's own starting numbers of the practice session of 17/12/2026; no personal record is kept in this repository.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert');
const ROOT = path.join(__dirname, '..');
const PUP = process.env.PUPPETEER_DIR || 'C:/Users/otema/.ttc/dev/tools/clicktest/node_modules', CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let puppeteer; try { puppeteer = require(path.join(PUP, 'puppeteer-core')); } catch (e) { console.log('NOT RUN: puppeteer-core not found in ' + PUP + ' (set PUPPETEER_DIR). This is a failure, not a pass.'); process.exit(2); }
if (!fs.existsSync(CHROME)) { console.log('NOT RUN: Chrome not found at ' + CHROME + ' (set CHROME). This is a failure, not a pass.'); process.exit(2); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!p.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
let n = 0; const ok = (name) => { n++; console.log('ok   ' + name); };
const seed = { app: 'gym-log', sessions: [{ id: 'session-2026-12-17', date: '2026-12-17', day: 'Day 3: Lift B (practice)', week: 0, practice: true, kept: 'full', body: { height: 172, kg: 78.5, waist: 84 }, exercises: [
  { name: 'Cable lat pulldown (or cable row)', key: 'pulldown', sets: [10, 10, 10].map((r) => ({ kg: 30, reps: r })) }, { name: 'Romanian deadlift from the rack', key: 'rdl', sets: [10, 10, 10].map((r) => ({ kg: 60, reps: r })) },
  { name: 'Incline dumbbell press', key: 'incline', implement: 'db', sets: [6, 6, 6].map((r) => ({ kg: 25, reps: r })) }, { name: 'Rear-foot-elevated split squat, slam ball or dumbbell', key: 'split', implement: 'ball', sets: [10, 10, 10].map((r) => ({ kg: 12, reps: r })) },
  { name: 'One-kettlebell carry', key: 'carry', sets: [{ kg: 20, sec: '' }] }], cardio: [] }] };
const b64 = Buffer.from(JSON.stringify(seed), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
(async () => {
  await new Promise((res) => server.listen(0, '127.0.0.1', res)); const port = server.address().port; assert.notStrictEqual(port, 5179); const base = 'http://127.0.0.1:' + port + '/';
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'gymapp-')), browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: prof, args: ['--no-first-run', '--window-position=-32000,-32000'] });
  const fails = []; try {
    const page = await browser.newPage(); await page.setViewport({ width: 390, height: 800 });
    page.on('pageerror', (e) => fails.push('page error: ' + e.message)); page.on('dialog', (d) => d.accept());
    await page.evaluateOnNewDocument(() => { const o = URL.createObjectURL; window.__blobs = []; URL.createObjectURL = function (b) { if (b && b.text) b.text().then((t) => window.__blobs.push(t)); return o.call(URL, b); }; HTMLAnchorElement.prototype.click = function () {}; Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); });
    // 1. an old 5-3-1 workout is on the phone before the new programme arrives
    await page.goto(base + 'index.html?home=1', { waitUntil: 'load' });
    const oldStore = JSON.stringify({ settings: { tm: { squat: 100 } }, sessions: [{ id: 'old1', date: '2026-11-12', day: 'Lower A', exercises: [{ name: 'Back squat', lift: 'squat', sets: [{ kg: 80, reps: 5, done: true }] }], cardio: [], rehab: [] }], sent: {} });
    await page.evaluate((s) => localStorage.setItem('gym.v1', s), oldStore);
    // 2. Friday 18/12/2026 opens with every field filled
    await page.goto(base + 'gym-session.html?d=2026-12-18#start=' + b64, { waitUntil: 'load' });
    assert(/starting numbers/i.test(await page.$eval('#msg', (e) => e.textContent)), 'the starting numbers are added'); ok('the start link adds the first saved record once and cleans the address');
    assert.strictEqual(await page.evaluate(() => location.hash), '', 'hash cleaned');
    const empties = await page.$$eval('.lift-card:not([data-cardio]) input[data-k=reps], .lift-card:not([data-cardio]) input[data-k=kg], .lift-card:not([data-cardio]) input[data-k=left], [data-cardio] input[data-k=min], [data-cardio] input[data-k=hrLo], [data-cardio] input[data-k=hrHi]', (els) => els.filter((e) => e.value.trim() === '').map((e) => e.getAttribute('aria-label') || e.id));
    assert.deepStrictEqual(empties, [], 'empty fields: ' + empties.join('; ')); ok('Friday 18/12 opens with every lift, minute and heart-rate field filled');
    assert(!(await page.$('#gapNote')) || !/kilometres|first-time/i.test(await page.$eval('#gapNote', (e) => e.textContent)), 'kilometres and first-time reps are no longer gaps'); ok('ride kilometres and first-time reps are not listed as gaps (they are rules now)');
    const w = await page.$$eval('.lift-card:not([data-cardio]) input[data-k=kg]', (els) => els.map((e) => e.value)); assert(w.includes('30'), 'the block pulldown follows the saved pulldown (30 kg): ' + w); ok('the pulldown block follows the saved Thursday weight');
    // 3. confirm one exercise as filled, edit another before pressing Done
    const dones = await page.$$('[data-done]'); const cards = await page.$$('.lift-card');
    const idxPull = await page.$$eval('.lift-card', (cs) => cs.findIndex((c) => c.getAttribute('data-key') === 'pulldownblock')), idxGob = await page.$$eval('.lift-card', (cs) => cs.findIndex((c) => c.getAttribute('data-key') === 'goblet'));
    await dones[idxPull].click();
    let st = JSON.parse(await page.evaluate(() => localStorage.getItem('ttc-gym-session-v1')));
    let rec = st.sessions['2026-12-18']; assert(rec && rec.exercises.length === 1, 'one exercise saved after one press'); assert.strictEqual(rec.exercises[0].filled, true); assert.deepStrictEqual(rec.exercises[0].sets.map((z) => z.kg), [30, 30]); ok('one press confirms an exercise as filled and saves it');
    assert.deepStrictEqual(await page.$$eval('.lift-card[data-key=goblet] input[data-k=kg]', (e) => e.map((x) => x.value)), ['12', '12']); assert.deepStrictEqual(await page.$$eval('.lift-card[data-key=goblet] input[data-k=reps]', (e) => e.map((x) => x.value)), ['8', '8']); ok('Friday goblet split squat arrives as the programme says: 12 kg slam ball, 8 reps');
    const card = cards[idxGob]; const repsIn = await card.$$('input[data-k=reps]'); await repsIn[0].click({ clickCount: 3 }); await repsIn[0].type('9'); const kgIn = await card.$('input[data-k=kg]'); await kgIn.click({ clickCount: 3 }); await kgIn.type('12');
    assert(/numbers I typed/i.test(await card.$eval('[data-done]', (e) => e.textContent)), 'the button says changes'); await dones[idxGob].click();
    st = JSON.parse(await page.evaluate(() => localStorage.getItem('ttc-gym-session-v1'))); rec = st.sessions['2026-12-18'];
    const g = rec.exercises.filter((e) => e.key === 'goblet')[0]; assert(g && g.filled === false && g.sets[0].kg === 12 && g.sets[0].reps === 9, 'edited exercise saved as typed: ' + JSON.stringify(g)); ok('an edited exercise saves what was typed');
    // an edit after Done is saved too
    await repsIn[1].click({ clickCount: 3 }); await repsIn[1].type('10'); await new Promise((r) => setTimeout(r, 700));
    st = JSON.parse(await page.evaluate(() => localStorage.getItem('ttc-gym-session-v1'))); assert.strictEqual(st.sessions['2026-12-18'].exercises.filter((e) => e.key === 'goblet')[0].sets[1].reps, 10); ok('an edit after Done is saved as well');
    // 4. next time builds on what was done: Friday 25/12 style check through the same page logic
    await page.goto(base + 'gym-session.html?d=2026-12-25', { waitUntil: 'load' });
    const g2 = await page.$$eval('.lift-card[data-key=goblet] input[data-k=kg]', (els) => els.map((e) => e.value)); assert.deepStrictEqual(g2, ['12', '12'], 'next time starts from the edited weight: ' + g2); ok('what was done (the edit) is what next time builds on');
    // 5. Send to PC makes a file the PC reads
    await page.goto(base + 'gym-session.html?d=2026-12-18', { waitUntil: 'load' }); await page.click('#send'); await new Promise((r) => setTimeout(r, 500));
    const blobs = await page.evaluate(() => window.__blobs); assert(blobs.length === 1, 'a file was made: ' + (await page.$eval('#msg', (e) => e.textContent))); const sent = JSON.parse(blobs[0]); assert.strictEqual(sent.app, 'gym-log'); assert(sent.sessions.some((x) => x.id === 'session-2026-12-18' && x.exercises.length >= 2)); ok('Send to PC makes a Gym log file with the saved session');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'phonelog-')); fs.writeFileSync(path.join(dir, 'training-2026-12-18.json'), blobs[0]);
    const gymLib = process.env.GYM_LIB || 'C:/Users/otema/.ttc/app/lib/gym.js';
    if (fs.existsSync(gymLib)) { const G = require(gymLib), got = G.phoneFiles(dir); assert.strictEqual(got.bad.length, 0, 'the PC reader refused the file'); assert(got.sessions.some((x) => x.id === 'session-2026-12-18' && x.exercises.length >= 2), 'the PC reader did not return the session'); ok('the PC reader (lib/gym.js) reads that file and returns the session'); } else console.log('NOT RUN: the PC reader ' + gymLib + ' is not here (set GYM_LIB)');
    // 6. a send with nothing saved says so
    await page.evaluate(() => localStorage.removeItem('ttc-gym-session-v1')); await page.goto(base + 'gym-session.html?d=2026-12-18', { waitUntil: 'load' }); await page.click('#send'); const bad = await page.$eval('#msg .msg', (e) => e.className + '|' + e.textContent); assert(/bad/.test(bad) && /nothing/i.test(bad), bad); ok('sending with nothing saved fails loudly');
    // 7. old workouts are still there and readable, the front page no longer shows the old plan
    await page.goto(base + 'index.html?home=1', { waitUntil: 'load' }); const front = await page.$eval('#main', (e) => e.textContent);
    assert(!/5-3-1|Lower A|training max|Back block/i.test(front), 'old plan text on the front page'); assert(/session/i.test(front)); ok('the front page shows the new programme, not the old plan');
    await page.click('nav [data-v=history]'); const hist = await page.$eval('#main', (e) => e.textContent); assert(/12\/11\/2026/.test(hist) && /Lower A/.test(hist) && /Back squat 80 kg x 5/.test(hist), hist.slice(0, 300)); ok('the old workout is still listed in History');
    assert.strictEqual(await page.evaluate(() => localStorage.getItem('gym.v1')), oldStore, 'the old store was changed'); ok('the old store is byte for byte unchanged');
    // 7b. every training day of the first two weeks opens without an error and shows its cards; Monday's runs confirm and are saved
    for (const d of ['2026-12-21', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-28', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-04', '2027-01-08']) {
      await page.goto(base + 'gym-session.html?d=' + d, { waitUntil: 'load' }); const nc = await page.evaluate(() => document.querySelectorAll('.lift-card').length); assert(nc >= 3, d + ' shows ' + nc + ' cards'); assert(!(await page.$('#app > p.msg.bad')), d + ' failed to open');
    }
    await page.goto(base + 'gym-session.html?d=2026-12-21', { waitUntil: 'load' }); assert(await page.$('#runCard'), 'Monday has the runs'); assert.strictEqual(await page.evaluate(() => document.querySelectorAll('[data-runrow]').length), 4, 'week 1 is 4 runs');
    await page.click('[data-tight=no]'); await page.click('#runDone'); st = JSON.parse(await page.evaluate(() => localStorage.getItem('ttc-gym-session-v1'))); assert(st.sessions['2026-12-21'].runs.done === true && st.sessions['2026-12-21'].runs.tight === 'no' && st.sessions['2026-12-21'].runs.step === 'E1'); ok('Monday: four easy runs pre-filled, confirmed with one press, saved');
    await page.goto(base + 'gym-session.html?d=2026-12-28', { waitUntil: 'load' }); assert.strictEqual(await page.evaluate(() => document.querySelectorAll('[data-runrow]').length), 5, 'week 2 is S1, 5 runs'); ok('the next Monday follows the step table');
    await page.goto(base + 'gym-session.html?d=2026-12-18#start=not-a-file', { waitUntil: 'load' }); assert(/could not be read/.test(await page.$eval('#msg', (e) => e.textContent))); ok('a broken start link says so on the page');
    // 7c. Thursday 24/12 (week 1) opens with the starting numbers of 17/12; the sent file keeps the body numbers
    await page.goto(base + 'gym-session.html?d=2026-12-24#start=' + b64, { waitUntil: 'load' });
    const th = await page.$$eval('.lift-card', (cs) => cs.map((c) => c.getAttribute('data-key') + ':' + Array.prototype.map.call(c.querySelectorAll('input[data-k=kg]'), (e) => e.value).join('/') + ':' + Array.prototype.map.call(c.querySelectorAll('input[data-k=reps],input[data-k=sec]'), (e) => e.value).join('/')));
    ['rdl:60/60/60:10/10/10', 'incline:25/25/25:6/6/6', 'pulldown:30/30/30:10/10/10', 'split:12/12/12:10/10/10'].forEach((x) => assert(th.includes(x), x + ' not in ' + th.join(' | '))); ok('Thursday week 1 opens with deadlift 60x10, incline dumbbells 25x6, pulldown 30x10, split squat 12 kg ball x10');
    assert(/Dumbbell step/.test(await page.$eval('#app', (e) => e.textContent))); await page.$eval('#dbstep', (e) => { e.value = '7'; }); await page.click('#dbsave'); assert(/multiple of 5/.test(await page.$eval('#msg', (e) => e.textContent)), 'a step that is not a multiple of 5 is refused'); await page.$eval('#dbstep', (e) => { e.value = '10'; }); await page.click('#dbsave'); assert.strictEqual(JSON.parse(await page.evaluate(() => localStorage.getItem('ttc-gym-session-v1'))).dbStep, 10); ok('the dumbbell step is a setting: 7 refused, 10 kept');
    // 7d. Monday: body numbers (blank, last values shown), a blank weight cannot be confirmed, a body-weight exercise confirms and keeps the body numbers
    await page.goto(base + 'gym-session.html?d=2026-12-21', { waitUntil: 'load' }); assert(/78.5 kg/.test(await page.$eval('#bodyCard', (e) => e.textContent)), 'last body numbers shown'); assert.strictEqual(await page.$eval('#bwt', (e) => e.value), ''); assert(!(await page.$('#bht')), 'height is asked once only'); ok('Monday asks the body numbers blank, shows the last values, and does not ask height again');
    const idxBench = await page.$$eval('.lift-card', (cs) => cs.findIndex((c) => c.getAttribute('data-key') === 'bench')); await (await page.$$('[data-done]'))[idxBench].click(); assert(/Type the weight/.test(await page.$eval('#msg', (e) => e.textContent)), 'blank weight refused'); ok('Done on a blank weight is refused with a visible line');
    await page.type('#bwt', '78'); await page.type('#bwa', '83.5'); const idxDb = await page.$$eval('.lift-card', (cs) => cs.findIndex((c) => c.getAttribute('data-key') === 'deadbug')); await (await page.$$('[data-done]'))[idxDb].click();
    const bs = JSON.parse(await page.evaluate(() => localStorage.getItem('ttc-gym-session-v1'))).sessions['2026-12-21']; assert(bs && bs.body && bs.body.kg === 78 && bs.body.waist === 83.5, JSON.stringify(bs && bs.body)); ok('the weekly body numbers are saved with the session');
    // 7e. design pass (17/12/2026): equipment settings, cable notch button, no more plates, ride kilometres reading, saved data stays readable
    const KEY = 'ttc-gym-session-v1', nowS = (async () => JSON.parse(await page.evaluate((k) => localStorage.getItem(k), KEY)));
    const realistic = { sessions: { '2026-12-16': { id: 'session-2026-12-16', date: '2026-12-16', day: 'Day 2', week: 0, kept: 'full', exercises: [], cardio: [{ kind: 'easy', km: 21.5, min: 60, hr: 135 }] },
      '2026-12-24': { id: 'session-2026-12-24', date: '2026-12-24', day: 'Day 3', week: 1, kept: 'full', exercises: [{ name: 'Cable lat pulldown (or cable row)', key: 'pulldown', sets: [12, 12, 12].map((r) => ({ kg: 30, reps: r, left: 5 })) }], cardio: [] },
      '2026-12-17': seed.sessions[0] }, sent: { '2026-12-16': '2026-12-16T20:00:00Z' }, pull: 'Bar row', dbStep: 5, equipSet1812: 1, futureKey: { keep: 'me' } };
    await page.evaluate((k) => localStorage.removeItem(k), 'ttc-gym-session-v1'); await page.goto(base + 'gym-session.html?d=2027-01-07', { waitUntil: 'load' }); assert.deepStrictEqual(await page.evaluate(() => ['hdl', 'dbmax', 'cstep'].map((i) => document.getElementById(i).value)), ['5', '50', '2.5']); ok('his equipment numbers (18/12/2026) show on the Equipment card of a phone that had none: handle 5, heaviest 50, notch 2.5');
    await page.evaluate((k, v) => localStorage.setItem(k, v), KEY, JSON.stringify(realistic));
    await page.goto(base + 'gym-session.html?d=2026-12-23', { waitUntil: 'load' });
    assert.strictEqual(await page.$eval('[data-cardio] input[data-k=km]', (e) => e.value), ''); assert.strictEqual(await page.$eval('[data-cardio] input[data-k=km]', (e) => e.placeholder), '21.5'); ok('a ride shows the last ride of the same kind as a grey reading, the box itself stays blank');
    await page.click('[data-cardio] [data-done]'); const afterRide = await nowS(); assert.strictEqual(afterRide.sessions['2026-12-23'].cardio[0].km, null, 'the reading is not saved as if typed');
    assert.deepStrictEqual(afterRide.sessions['2026-12-16'], realistic.sessions['2026-12-16']); assert.deepStrictEqual(afterRide.sent, realistic.sent); assert.strictEqual(afterRide.pull, 'Bar row'); assert.deepStrictEqual(afterRide.futureKey, { keep: 'me' }); ok('saved sessions, sent marks, choices and unknown keys stay readable and unchanged after a save');
    await page.goto(base + 'gym-session.html?d=2027-01-07', { waitUntil: 'load' });
    assert(await page.$('[data-notch]'), 'the notch button is there'); const k0 = await page.$$eval('.lift-card[data-key=pulldown] input[data-k=kg]', (e) => e.map((x) => x.value)); assert.deepStrictEqual(k0, ['30', '30', '30'], 'last time\'s weight is filled');
    await page.click('[data-notch]'); assert(/not set yet/.test(await page.$eval('#msg', (e) => e.textContent))); assert.deepStrictEqual(await page.$$eval('.lift-card[data-key=pulldown] input[data-k=kg]', (e) => e.map((x) => x.value)), ['30', '30', '30']); ok('the +1 notch button with no notch size set says so and changes nothing');
    await page.$eval('#cstep', (e) => { e.value = '2.5'; }); await page.$eval('#hdl', (e) => { e.value = '4'; }); await page.$eval('#dbmax', (e) => { e.value = '40'; }); await page.click('#dbsave');
    let eq = await nowS(); assert(eq.cableStep === 2.5 && eq.handle === 4 && eq.dbMax === 40 && eq.dbStep === 5, JSON.stringify(eq)); ok('Equipment: handle weight, heaviest dumbbell and cable notch are saved as settings');
    await page.goto(base + 'gym-session.html?d=2027-01-07', { waitUntil: 'load' }); await page.click('[data-notch]'); assert.deepStrictEqual(await page.$$eval('.lift-card[data-key=pulldown] input[data-k=kg]', (e) => e.map((x) => x.value)), ['32.5', '32.5', '32.5']); ok('with the notch size set, +1 notch adds it to every set');
    await page.$eval('#cstep', (e) => { e.value = ''; }); await page.$eval('#dbmax', (e) => { e.value = ''; }); await page.click('#dbsave'); eq = await nowS(); assert(eq.cableStep === undefined && eq.dbMax === undefined && eq.handle === 4); ok('a blank equipment box removes that setting');
    await page.goto(base + 'gym-session.html?d=2026-12-24', { waitUntil: 'load' }); await page.click('.lift-card[data-key=incline] [data-noplates]'); eq = await nowS(); assert.strictEqual(eq.dbMax, 25); assert.strictEqual(eq.futureKey.keep, 'me'); ok('"No more plates" makes the typed dumbbell weight the maximum');
    // measured styles at phone size, light and dark: touch targets, input size, overflow, contrast of the pressed Done button
    for (const scheme of ['light', 'dark']) {
      await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }]); await page.goto(base + 'gym-session.html?d=2026-12-24', { waitUntil: 'load' });
      const m = await page.evaluate(() => {
        const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map(Number).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
        const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
        const small = [...document.querySelectorAll('button, input')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.outerHTML.slice(0, 60));
        const smallFont = [...document.querySelectorAll('input')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).length;
        const nums = [...document.querySelectorAll('.setrow input')].map((e) => parseFloat(getComputedStyle(e).fontSize)); const d = document.querySelector('.donebtn'); d.setAttribute('aria-pressed', 'true'); const cs = getComputedStyle(d);
        const mn = [...document.querySelectorAll('.setrow input')].every((e) => e.getAttribute('inputmode') === 'decimal' || e.getAttribute('inputmode') === 'numeric');
        return { small, smallFont, minNum: Math.min.apply(null, nums), over: document.documentElement.scrollWidth - innerWidth, done: cr(cs.color, cs.backgroundColor), sticky: getComputedStyle(document.querySelector('.actions')).position, pad: mn };
      });
      assert.deepStrictEqual(m.small, [], scheme + ' controls under 44px: ' + m.small.join(' ')); assert.strictEqual(m.smallFont, 0, scheme + ' an input under 16px (iOS would zoom)'); assert(m.minNum >= 22, 'set numbers are big'); assert(m.over <= 0, scheme + ' sideways overflow ' + m.over); assert(m.done >= 4.5, scheme + ' pressed Done contrast ' + m.done); assert.strictEqual(m.sticky, 'sticky'); assert(m.pad, 'number pad on every set box');
      await page.goto(base + 'index.html?home=1', { waitUntil: 'load' }); const ix = await page.evaluate(() => { const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map(Number).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }; const p = getComputedStyle(document.querySelector('.btn.primary')), x = lum(p.color), y = lum(p.backgroundColor), pb = lum(getComputedStyle(document.body).backgroundColor);
        return { navH: Math.min.apply(null, [...document.querySelectorAll('nav button')].map((e) => e.getBoundingClientRect().height)), btn: (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05), onPaper: (Math.max(y, pb) + 0.05) / (Math.min(y, pb) + 0.05), over: document.documentElement.scrollWidth - innerWidth }; });
      assert(ix.navH >= 44 && ix.btn >= 4.5 && ix.onPaper >= 3 && ix.over <= 0, scheme + ' front page ' + JSON.stringify(ix));
    }
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]); ok('measured at 390 px, light and dark: every control 44 px or more, inputs 16 px or more, set numbers 22 px or more, no sideways overflow, contrast 4.5 or more, Save bar sticky, front page buttons clear on the paper');
    // 8. service worker cache bumped and covers the new files
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'); assert(/gym-log-v10/.test(sw)); ['gym-session.html', 'gym-plan.js', 'gym-fill.js'].forEach((f) => { assert(sw.includes("'" + f + "'") && fs.existsSync(path.join(ROOT, f)), f); }); ok('sw.js cache is v9 and holds the session page, plan and pre-fill');
  } catch (e) { fails.push(e.message); } finally { await browser.close(); server.close(); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) {} }
  if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); } console.log(n + ' passed');
})();
