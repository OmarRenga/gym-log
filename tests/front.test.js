// Front page: ride tiles and weeks-in-a-row. Run: node tests/front.test.js (same setup as page.test.js)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert');
const ROOT = path.join(__dirname, '..');
const PUP = process.env.PUPPETEER_DIR || 'C:/Users/otema/.ttc/dev/tools/clicktest/node_modules', CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let puppeteer; try { puppeteer = require(path.join(PUP, 'puppeteer-core')); } catch (e) { console.log('NOT RUN: puppeteer-core not found'); process.exit(2); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
let n = 0; const ok = (m) => { n++; console.log('ok   ' + m); };
const pad = (x) => String(x).padStart(2, '0'), ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
(async () => {
  await new Promise((res) => server.listen(0, '127.0.0.1', res)); const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'gymfront-')), args: ['--no-first-run', '--window-position=-32000,-32000'] });
  const fails = []; try {
    const page = await browser.newPage(); await page.setViewport({ width: 390, height: 800 }); page.on('pageerror', (e) => fails.push(e.message));
    const set = async (store) => { await page.goto(base + 'index.html?home=1', { waitUntil: 'load' }); await page.evaluate((s) => { localStorage.clear(); if (s) localStorage.setItem('ttc-gym-session-v1', JSON.stringify(s)); }, store); await page.goto(base + 'index.html?v=history', { waitUntil: 'load' }); };
    const sess = (d, cardio) => ({ id: 'session-' + d, date: d, day: 'Day', exercises: [], cardio: cardio || [] });
    await set(null); assert(!(await page.$('#streak')), 'streak shown with no history'); assert(!/weeks? in a row/.test(await page.$eval('#main', (e) => e.textContent))); ok('no history: no weeks-in-a-row line');
    const mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7)); const wk = (k) => ymd(new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() - 7 * k + 2));
    const ss = {}; [0, 1, 2].forEach((k) => { ss[wk(k)] = sess(wk(k)); }); ss[wk(4)] = sess(wk(4));
    await set({ sessions: ss, sent: {} }); assert.strictEqual(await page.$eval('#streak', (e) => e.textContent.trim()), '3 weeks in a row'); ok('workouts this week and the two before count 3 (a gap stops it)');
    const s2 = {}; [1, 2].forEach((k) => { s2[wk(k)] = sess(wk(k)); }); await set({ sessions: s2, sent: {} }); assert(/^2 weeks/.test(await page.$eval('#streak', (e) => e.textContent.trim()))); ok('last week still counts when this week is empty');
    const d = wk(0);
    await set({ sessions: { [d]: sess(d, [{ type: 'Cycling', kind: 'easy', km: 21.5, min: 60, hr: 135 }]) }, sent: {} });
    let t = await page.$$eval('#newList .tile', (e) => e.map((x) => x.textContent)); assert.strictEqual(t.length, 3, t.join('|')); assert(/21\.5/.test(t[0]) && /1 h 00/.test(t[1]) && /21\.5.*km\/h/.test(t[2]), t.join('|')); ok('a ride with km and time shows three tiles, speed 21.5 km/h');
    await set({ sessions: { [d]: sess(d, [{ type: 'Cycling', kind: 'easy', km: 20, min: null, hr: null }]) }, sent: {} });
    t = await page.$$eval('#newList .tile', (e) => e.map((x) => x.textContent)); assert.strictEqual(t.length, 1, t.join('|')); assert(!/km\/h|NaN/.test(await page.$eval('#main', (e) => e.textContent))); ok('a ride missing time shows only km, no speed tile, no NaN');
    assert.deepStrictEqual(fails, []);
  } finally { await browser.close(); server.close(); }
  console.log(n + ' passed');
})().catch((e) => { console.log('FAIL ' + (e.stack || e)); process.exit(1); });
