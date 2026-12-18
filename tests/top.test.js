// Top of the session page on an iPhone in the installed (home-screen) mode (the notch inset is what differs there; Chrome cannot emulate display-mode): 390x844, a 47 px notch inset, dark.
// Run: node tests/top.test.js [folder]   (folder defaults to this repository; point it at an older checkout to see it fail).
// A browser cannot fake env(safe-area-inset-top), so the test server rewrites that one expression to 47px in the page it serves.
// Checks: the pinned progress line sits no lower than inset + 16 px, stays there after scrolling, and "Gym log home" is one line, at least 44 px tall.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..')), INSET = 47;
const PUP = process.env.PUPPETEER_DIR || 'C:/Users/otema/.ttc/dev/tools/clicktest/node_modules', CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let puppeteer; try { puppeteer = require(path.join(PUP, 'puppeteer-core')); } catch (e) { console.log('NOT RUN: puppeteer-core not found in ' + PUP); process.exit(2); }
if (!fs.existsSync(CHROME)) { console.log('NOT RUN: Chrome not found'); process.exit(2); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!p.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } if (p.endsWith('.html')) b = Buffer.from(b.toString('utf8').replace(/env\(safe-area-inset-top[^)]*\)/g, INSET + 'px'), 'utf8');
    r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise((res) => server.listen(0, '127.0.0.1', res)); const base = 'http://127.0.0.1:' + server.address().port + '/';
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'gymtop-')), browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: prof, args: ['--no-first-run', '--window-position=-32000,-32000'] });
  const fails = []; let line = '';
  try {
    const page = await browser.newPage(); await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
    await page.goto(base + 'gym-session.html?d=2026-12-18', { waitUntil: 'load' }); await page.waitForSelector('#prog');
    const m = await page.evaluate(() => { const a = document.querySelector('.top a'), rg = document.createRange(); rg.selectNodeContents(a);
      return { prog: document.querySelector('#prog').getBoundingClientRect().top, bar: document.querySelector('#progbar').getBoundingClientRect().top, link: a.getBoundingClientRect().height, lines: rg.getClientRects().length, linkW: a.getBoundingClientRect().width, right: a.getBoundingClientRect().right }; });
    line = 'progress line top ' + Math.round(m.prog) + ' px (limit ' + (INSET + 16) + '), link height ' + Math.round(m.link) + ' px, link text lines ' + m.lines;
    if (m.prog > INSET + 16) fails.push('the progress line starts ' + Math.round(m.prog) + ' px from the top; it must be at most ' + (INSET + 16));
    if (m.prog < INSET) fails.push('the progress line is under the status bar (' + Math.round(m.prog) + ' px)');
    if (m.lines !== 1) fails.push('"Gym log home" wraps onto ' + m.lines + ' lines'); if (m.link < 44) fails.push('"Gym log home" is only ' + Math.round(m.link) + ' px tall'); if (m.right > 390) fails.push('"Gym log home" runs off the screen');
    await page.evaluate(() => window.scrollTo(0, 500)); await new Promise((r) => setTimeout(r, 200));
    const b2 = await page.evaluate(() => document.querySelector('#progbar').getBoundingClientRect().top); if (Math.abs(b2) > 1) fails.push('after scrolling the pinned bar sits ' + b2 + ' px from the top, not 0');
  } catch (e) { fails.push(e.message); } finally { await browser.close(); server.close(); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) {} }
  console.log(line); if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); } console.log('ok   top of the session page: progress line under the notch, Gym log home on one line');
})();
