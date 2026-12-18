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
    // solid bar: opaque background, nothing painted over it, nothing seen through it
    const bar = await page.evaluate(() => { const b = document.querySelector('#progbar'), cs = getComputedStyle(b), m = /rgba?(([^)]+))/.exec(cs.backgroundColor), parts = m ? m[1].split(/[ ,/]+/).filter(Boolean) : [], alpha = parts.length > 3 ? parseFloat(parts[3]) : 1;
      const r = b.getBoundingClientRect(), pts = [[10, r.top + 3], [195, r.top + 3], [380, r.top + 3], [10, r.bottom - 3], [195, r.bottom - 3], [380, r.bottom - 3]], bad = pts.filter((q) => { const el = document.elementFromPoint(q[0], q[1]); return !(el && b.contains(el)); }).length;
      return { alpha, img: cs.backgroundImage, bf: cs.backdropFilter || cs.webkitBackdropFilter || 'none', op: cs.opacity, z: cs.zIndex, bad }; });
    if (bar.alpha !== 1) fails.push('the pinned bar background is not fully solid (alpha ' + bar.alpha + ')'); if (bar.img !== 'none') fails.push('the pinned bar has a background image'); if (bar.bf !== 'none') fails.push('the pinned bar has a backdrop filter'); if (+bar.op !== 1) fails.push('the pinned bar is transparent');
    if (bar.bad) fails.push(bar.bad + ' of 6 points on the pinned bar are covered by another element');
    line += ', bar alpha ' + bar.alpha;
    // the bike block: one line per label, boxes of a row on the same top
    await page.evaluate(() => { const c = document.querySelector('[data-cardio="1"]'); if (c) c.scrollIntoView(); });
    const bike = await page.evaluate(() => { const out = []; document.querySelectorAll('[data-cardio="1"] .row3').forEach((row, i) => { const labs = [], tops = [];
        row.querySelectorAll('label').forEach((l) => { const g = document.createRange(); g.selectNodeContents(l); labs.push({ t: l.textContent, lines: g.getClientRects().length, over: l.scrollWidth > l.clientWidth + 1 }); });
        row.querySelectorAll('input').forEach((x) => tops.push(x.getBoundingClientRect().top)); out.push({ i, labs, tops }); }); return out; });
    if (!bike.length) fails.push('no bike block found on the page'); let nb = 0;
    bike.forEach((r) => { r.labs.forEach((l) => { nb++; if (l.lines !== 1) fails.push('bike label "' + l.t + '" runs over ' + l.lines + ' lines'); if (l.over) fails.push('bike label "' + l.t + '" is wider than its box'); }); if (Math.max.apply(null, r.tops) - Math.min.apply(null, r.tops) > 2) fails.push('bike row ' + r.i + ': the boxes are not on one top (' + r.tops.map(Math.round).join(', ') + ')'); });
    line += ', ' + nb + ' bike labels checked';
  } catch (e) { fails.push(e.message); } finally { await browser.close(); server.close(); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) {} }
  console.log(line); if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); } console.log('ok   top of the session page: progress line under the notch, Gym log home on one line, solid bar, bike labels on one line and boxes level');
})();
