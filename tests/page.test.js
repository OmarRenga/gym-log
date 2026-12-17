// Headless browser test of the phone app (never port 5179; the test server takes a free port). Run: node tests/page.test.js
// Needs puppeteer-core and Chrome: PUPPETEER_DIR (a node_modules folder holding puppeteer-core) and CHROME may be set; the defaults are this PC's.
// The numbers are made up for the test: no real training record is kept in this repository.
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
const seed = { app: 'gym-log', sessions: [{ id: 'session-2026-12-17', date: '2026-12-17', day: 'Day 3: Lift B (practice)', week: 0, kept: 'full', exercises: [
  { name: 'Cable lat pulldown (or cable row)', sets: [10, 10, 10].map((r) => ({ kg: 40, reps: r })) }, { name: 'Romanian deadlift from the rack', sets: [10, 10, 10].map((r) => ({ kg: 60, reps: r })) }], cardio: [] }] };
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
    assert((await page.$eval('#gapNote', (e) => e.textContent)).includes('kilometres'), 'kilometres are named as left blank'); ok('the one blank (ride kilometres) is stated on the page');
    const w = await page.$$eval('.lift-card:not([data-cardio]) input[data-k=kg]', (els) => els.map((e) => e.value)); assert(w.includes('40'), 'the block pulldown follows the saved pulldown (40 kg): ' + w); ok('the pulldown block follows the saved Thursday weight');
    // 3. confirm one exercise as filled, edit another before pressing Done
    const dones = await page.$$('[data-done]'); const cards = await page.$$('.lift-card');
    const idxPull = await page.$$eval('.lift-card', (cs) => cs.findIndex((c) => c.getAttribute('data-key') === 'pulldownblock')), idxGob = await page.$$eval('.lift-card', (cs) => cs.findIndex((c) => c.getAttribute('data-key') === 'goblet'));
    await dones[idxPull].click();
    let st = JSON.parse(await page.evaluate(() => localStorage.getItem('ttc-gym-session-v1')));
    let rec = st.sessions['2026-12-18']; assert(rec && rec.exercises.length === 1, 'one exercise saved after one press'); assert.strictEqual(rec.exercises[0].filled, true); assert.deepStrictEqual(rec.exercises[0].sets.map((z) => z.kg), [40, 40]); ok('one press confirms an exercise as filled and saves it');
    const card = cards[idxGob]; const repsIn = await card.$$('input[data-k=reps]'); await repsIn[0].click({ clickCount: 3 }); await repsIn[0].type('9'); const kgIn = await card.$('input[data-k=kg]'); await kgIn.click({ clickCount: 3 }); await kgIn.type('12');
    assert(/with my changes/i.test(await card.$eval('[data-done]', (e) => e.textContent)), 'the button says changes'); await dones[idxGob].click();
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
    // 8. service worker cache bumped and covers the new files
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'); assert(/gym-log-v6/.test(sw)); ['gym-session.html', 'gym-plan.js', 'gym-fill.js'].forEach((f) => { assert(sw.includes("'" + f + "'") && fs.existsSync(path.join(ROOT, f)), f); }); ok('sw.js cache is v6 and holds the session page, plan and pre-fill');
  } catch (e) { fails.push(e.message); } finally { await browser.close(); server.close(); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) {} }
  if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); } console.log(n + ' passed');
})();
