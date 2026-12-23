// Phone sync test (19/12/2026): a finished session is posted to the PC's form in the background, retried until it goes, marked, and the lines are readable in light and dark.
// Hidden headless Chrome at 390x844; the form address is a fake one answered by the test (nothing leaves this PC). Run: node tests/sync.test.js
// Needs puppeteer-core and Chrome: PUPPETEER_DIR and CHROME may be set; the defaults are this PC's.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert');
const ROOT = path.join(__dirname, '..');
const PUP = process.env.PUPPETEER_DIR || 'C:/Users/otema/.ttc/dev/tools/clicktest/node_modules', CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let puppeteer; try { puppeteer = require(path.join(PUP, 'puppeteer-core')); } catch (e) { console.log('NOT RUN: puppeteer-core not found in ' + PUP + '. This is a failure, not a pass.'); process.exit(2); }
if (!fs.existsSync(CHROME)) { console.log('NOT RUN: Chrome not found at ' + CHROME + '. This is a failure, not a pass.'); process.exit(2); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!p.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
let n = 0; const ok = (name) => { n++; console.log('ok   ' + name); };
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfakefakefake/formResponse', CODE = 'test-code-1234567890', ENTRY = 'entry.987654';
const pack = (o) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const link = '#sync=' + pack({ u: FORM, e: ENTRY, c: CODE });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// contrast of the text of the matching elements against the colour behind them (WCAG 2.2 AA: 4.5 for text)
const contrast = (sel) => `(() => { const rgb = (s) => { const m = /rgba?\\(([^)]+)\\)/.exec(s); const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; const L = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const mix = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const back = (el) => { const st = []; for (let e = el; e; e = e.parentElement) st.push(rgb(getComputedStyle(e).backgroundColor)); let c = { r: 255, g: 255, b: 255, a: 1 }; for (let i = st.length - 1; i >= 0; i--) c = mix(st[i], c); return c; };
  return Array.from(document.querySelectorAll(${JSON.stringify(sel)})).filter((e) => e.offsetParent !== null).map((e) => { const bg = back(e), fg = mix(rgb(getComputedStyle(e).color), bg), a = L(fg), b = L(bg); return { sel: ${JSON.stringify(sel)}, text: e.textContent.trim().slice(0, 40), ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), h: e.getBoundingClientRect().height }; }); })()`;
(async () => {
  await new Promise((res) => server.listen(0, '127.0.0.1', res)); const base = 'http://127.0.0.1:' + server.address().port + '/';
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'gymsync-')), browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: prof, args: ['--no-first-run', '--window-position=-32000,-32000'] });
  const fails = []; try {
    const page = await browser.newPage(); await page.setViewport({ width: 390, height: 844 });
    page.on('pageerror', (e) => fails.push('page error: ' + e.message)); page.on('dialog', (d) => d.accept());
    let mode = 'ok'; const posts = [];
    await page.setRequestInterception(true);
    page.on('request', (req) => { if (/docs\.google\.com/.test(req.url())) { if (req.method() === 'POST') posts.push({ url: req.url(), body: req.postData() || '', mode }); if (mode === 'fail') return req.abort('failed'); return req.respond({ status: 200, contentType: 'text/html', body: 'ok' }); } req.continue(); });
    const store = () => page.evaluate(() => JSON.parse(localStorage.getItem('ttc-gym-sync-v1') || 'null'));
    const line = () => page.$eval('#sentLine', (e) => ({ text: e.textContent, cls: e.className }));
    const finishSession = async () => {
      await page.evaluate(() => { const b = document.querySelector('.lift-card:not([data-cardio]) [data-tick]'); b.click(); });
      await page.click('#finish'); await sleep(300); if (await page.$('#finTick')) { await page.click('#finTick'); await sleep(300); }
      assert(await page.$('#summary'), 'the summary is shown after Finish');
    };
    // 1. not connected: the box shows; a wrong paste says so; the real link pasted connects
    await page.goto(base + 'gym-session.html?d=2026-12-18', { waitUntil: 'load' }); await sleep(500);
    assert(await page.$eval('#syncBox', (e) => !e.hidden), 'the connect box shows while not connected');
    await page.type('#syncLink', 'https://example.com/#nothing'); await page.click('#syncUse'); assert(/not the PC link/.test(await page.$eval('#msg', (e) => e.textContent)));
    assert.strictEqual(await store(), null, 'a wrong link stores nothing');
    await page.$eval('#syncLink', (e) => { e.value = ''; }); await page.type('#syncLink', 'https://omarrenga.github.io/gym-log/gym-session.html' + link); await page.click('#syncUse');
    assert(/Finished sessions are now sent to the computer/.test(await page.$eval('#msg', (e) => e.textContent))); assert(await page.$eval('#syncBox', (e) => e.hidden), 'the box hides once connected');
    ok('the connect box takes the pasted link, refuses a wrong one, then hides');
    // 2. the one-time link itself: opens on a fresh page, stores the pack, cleans the address, says so
    await page.evaluate(() => localStorage.clear()); await page.goto('about:blank'); await page.goto(base + 'gym-session.html?d=2026-12-18' + link, { waitUntil: 'load' }); await sleep(500);
    const s0 = await store(); assert(s0 && s0.u === FORM && s0.e === ENTRY && s0.c === CODE, JSON.stringify(s0)); assert.strictEqual(await page.evaluate(() => location.hash), ''); assert(/Finished sessions are now sent to the computer/.test(await page.$eval('#msg', (e) => e.textContent)));
    const bad = await page.evaluate((h) => { localStorage.removeItem('ttc-gym-sync-v1'); return window.GymSync.connect('#sync=' + btoa(JSON.stringify({ u: 'https://evil.example/formResponse', e: 'entry.1', c: 'abcdefghij' })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')).kind; }); assert.strictEqual(bad, 'bad', 'an address that is not a Google form post is refused');
    await page.goto('about:blank'); await page.goto(base + 'gym-session.html?d=2026-12-18' + link, { waitUntil: 'load' }); await sleep(300); ok('the one-time link stores the address and code, cleans the address, and refuses an address that is not a Google form');
    assert(!(await fs.promises.readFile(path.join(ROOT, 'sync.js'), 'utf8')).includes('1FAIpQLS'), 'no form address in the public code');
    // 3. Done on a session posts it with the code, marks it sent
    mode = 'ok'; await finishSession(); await sleep(600);
    assert.strictEqual(posts.length, 1, 'one post: ' + posts.length); const p0 = posts[0]; assert.strictEqual(p0.url, FORM);
    const pv = new URLSearchParams(p0.body).get(ENTRY); assert(pv && pv.startsWith('GYM1|' + CODE + '|'), 'answer starts with the code'); const rec = JSON.parse(pv.split('|').slice(2).join('|')); assert.strictEqual(rec.id, 'session-2026-12-18'); assert(rec.end && rec.exercises.length >= 1);
    const s1 = await store(); assert(s1.sent['2026-12-18'] && !s1.q['2026-12-18'], 'marked sent: ' + JSON.stringify(s1)); assert(/cannot see whether Google took it/.test(await page.$eval('#summary', (e) => e.textContent)), 'the summary does not claim the PC has it'); ok('Done posts the session with the sync code, once, and marks it sent');
    await page.goto(base + 'gym-session.html?d=2026-12-18', { waitUntil: 'load' }); await sleep(800); assert.strictEqual(posts.length, 1, 'opening again sends nothing twice'); const l1 = await line(); assert(/^Every finished session has left this phone\. It cannot see whether Google took it: check the Gym page on the PC\.$/.test(l1.text), l1.text); ok('opening again does not send it twice; the line says it is sent');
    // 4. no signal: queued, line says waiting, retried when the signal is back (online event), then marked
    await page.goto(base + 'gym-session.html?d=2026-12-17', { waitUntil: 'load' }); await sleep(300); mode = 'fail'; await finishSession(); await sleep(600);
    const s2 = await store(); assert(!s2.sent['2026-12-17'] && s2.q['2026-12-17'], 'queued, not marked: ' + JSON.stringify(s2)); const failedPosts = posts.filter((x) => x.mode === 'fail').length; assert(failedPosts >= 1);
    await page.goto(base + 'gym-session.html?d=2026-12-17', { waitUntil: 'load' }); await sleep(800); const l2 = await line(); assert(/^Waiting to send to the PC/.test(l2.text), l2.text); assert(/wait/.test(l2.cls)); ok('with no signal the post fails, nothing is marked, and the line says it is waiting');
    mode = 'ok'; await page.evaluate(() => window.dispatchEvent(new Event('online'))); await sleep(800); const s3 = await store(); assert(s3.sent['2026-12-17'] && !s3.q['2026-12-17'], 'marked after the retry: ' + JSON.stringify(s3)); assert(posts.filter((x) => x.mode === 'ok' && /session-2026-12-17/.test(decodeURIComponent(x.body.replace(/\+/g, ' ')))).length === 1);
    assert(/^Every finished session has left this phone/.test((await line()).text)); ok('when the signal is back the same session is posted once more and then marked');
    // 5. a session edited after it was sent is sent again; unsent for 24 hours shows the one plain line
    await page.evaluate(() => { const k = 'ttc-gym-session-v1', s = JSON.parse(localStorage.getItem(k)); s.sessions['2026-12-17'].painAfter = 3; localStorage.setItem(k, JSON.stringify(s)); }); mode = 'fail';
    await page.evaluate(() => window.GymSync.flush()); await sleep(500); assert.strictEqual((await page.evaluate(() => window.GymSync.pending())).length, 1, 'the edited session is pending again');
    await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('ttc-gym-sync-v1')); c.q['2026-12-17'] = new Date(Date.now() - 25 * 3600e3).toISOString(); localStorage.setItem('ttc-gym-sync-v1', JSON.stringify(c)); });
    await page.goto(base + 'gym-session.html?d=2026-12-17', { waitUntil: 'load' }); await sleep(900); const l3 = await line(); assert.strictEqual(l3.text, 'Not sent to the PC yet: no connection.'); assert(/bad/.test(l3.cls)); ok('unsent for 24 hours shows "Not sent to the PC yet: no connection."');
    // 6. readable in light and dark: the sync line (all three states), the connect box, the buttons; 44 px targets
    const check = async (scheme) => {
      await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }]); const rows = [];
      mode = 'fail'; await page.evaluate((l) => { window.GymSync.connect(l); const c = JSON.parse(localStorage.getItem('ttc-gym-sync-v1')); c.sent = {}; c.q['2026-12-17'] = new Date(Date.now() - 25 * 3600e3).toISOString(); localStorage.setItem('ttc-gym-sync-v1', JSON.stringify(c)); }, link); await page.goto(base + 'gym-session.html?d=2026-12-17', { waitUntil: 'load' }); await sleep(900); rows.push(...await page.evaluate(contrast('#sentLine')));   // bad (24 h)
      await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('ttc-gym-sync-v1')); c.q['2026-12-17'] = new Date().toISOString(); localStorage.setItem('ttc-gym-sync-v1', JSON.stringify(c)); }); await page.goto(base + 'gym-session.html?d=2026-12-17', { waitUntil: 'load' }); await sleep(900); rows.push(...await page.evaluate(contrast('#sentLine')));   // waiting
      mode = 'ok'; await page.evaluate(() => window.GymSync.flush()); await sleep(600); await page.reload({ waitUntil: 'load' }); await sleep(500); rows.push(...await page.evaluate(contrast('#sentLine')));   // sent
      await page.evaluate(() => localStorage.removeItem('ttc-gym-sync-v1')); await page.reload({ waitUntil: 'load' }); await sleep(500);
      rows.push(...await page.evaluate(contrast('#syncBox h2, #syncBox p, #syncBox label, #syncBox input, #syncBox button')));
      const bad = rows.filter((r) => r.ratio < 4.5); assert(rows.length >= 8, scheme + ': elements measured ' + rows.length); assert.deepStrictEqual(bad, [], scheme + ' contrast below 4.5: ' + JSON.stringify(bad));
      const tall = (await page.evaluate(contrast('#syncBox input, #syncBox button'))).filter((r) => r.h < 44); assert.deepStrictEqual(tall, [], scheme + ' targets under 44 px');
      return Math.min.apply(null, rows.map((r) => r.ratio)).toFixed(2);
    };
    const lo = await check('light'), dk = await check('dark'); ok('every new line and control is readable in light (lowest ratio ' + lo + ') and dark (lowest ratio ' + dk + '), AA 4.5, targets 44 px');
    // 7. the front page: History does not call a synced session "(not sent)"
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]); await page.evaluate((l) => { localStorage.removeItem('ttc-gym-sync-v1'); }, link); await page.goto('about:blank'); await page.goto(base + 'gym-session.html?d=2026-12-17' + link, { waitUntil: 'load' }); await sleep(900);
    await page.goto(base + 'index.html?v=history', { waitUntil: 'load' }); await sleep(500); const hist = await page.$eval('#newList', (e) => e.textContent); assert(/18\/12\/2026/.test(hist) && !/not sent/.test(hist), 'history: ' + hist.slice(0, 200)); ok('History on the front page does not list a synced session as "(not sent)"');
  } catch (e) { fails.push(e.stack || e.message || String(e)); }
  await browser.close(); server.close(); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) {}
  if (fails.length) { console.log('FAIL\n' + fails.join('\n')); process.exit(1); }
  console.log('SYNC TEST OK, ' + n + ' checks'); process.exit(0);
})();
