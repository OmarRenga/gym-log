// The version card folds to one line once a version is picked (18/12/2026). Hidden headless Chrome, 390x844 (iPhone size).
// Run: node tests/fold.test.js [folder]
// Checks: before a pick the card is open; with a pick the first exercise's top is inside the first screen (y < 844) without scrolling;
// the fold holds after a reload; a press on the line reopens it; the line is 44 px tall at least, focusable with a visible ring; reduced motion switches the motion off; contrast in light and dark.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const PUP = process.env.PUPPETEER_DIR || 'C:/Users/otema/.ttc/dev/tools/clicktest/node_modules', CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let puppeteer; try { puppeteer = require(path.join(PUP, 'puppeteer-core')); } catch (e) { console.log('NOT RUN: puppeteer-core not found in ' + PUP); process.exit(2); }
if (!fs.existsSync(CHROME)) { console.log('NOT RUN: Chrome not found'); process.exit(2); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!p.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const rgb = (s) => (/rgba?\(([^)]+)\)/.exec(s)[1].split(/[ ,/]+/).filter(Boolean).slice(0, 3).map(Number));
(async () => {
  await new Promise((res) => server.listen(0, '127.0.0.1', res)); const base = 'http://127.0.0.1:' + server.address().port + '/';
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'gymfold-')), browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: prof, args: ['--no-first-run', '--window-position=-32000,-32000'] });
  const fails = [], out = [], url = base + 'gym-session.html?d=2026-12-18';
  const firstTop = (page) => page.evaluate(() => { const c = document.querySelector('.lift-card'); return { y: c.getBoundingClientRect().top + window.scrollY, scroll: window.scrollY }; });
  try {
    const page = await browser.newPage(); await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    page.on('pageerror', (e) => fails.push('page error: ' + e.message));
    await page.goto(url, { waitUntil: 'load' }); await page.waitForSelector('#vcard');
    const st = () => page.evaluate(() => ({ folded: document.getElementById('vcard').classList.contains('folded'), exp: document.getElementById('vsum').getAttribute('aria-expanded'), sumShown: !document.getElementById('vsum').hidden, h: document.getElementById('vcard').getBoundingClientRect().height - (document.getElementById('vsafe') ? document.getElementById('vsafe').getBoundingClientRect().height : 0), safe: (function () { var e = document.getElementById('vsafe'); if (!e) return false; var r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.height > 20 && cs.visibility !== 'hidden' && !e.closest('[inert]'); })(), name: document.getElementById('vname').textContent }));
    const s0 = await st(), before0 = await firstTop(page);
    if (s0.folded) fails.push('before a pick the card is folded'); if (s0.sumShown) fails.push('before a pick the one-line summary is showing');
    await page.click('[data-kept="swap"]'); await sleep(500);
    const s1 = await st(), before = await firstTop(page);
    // "before" = pick made but card open is measured first, then folded: take the open figure from s0 (no pick yet, same card height)
    if (!s1.folded) fails.push('after a pick the card did not fold'); if (s1.exp !== 'false') fails.push('aria-expanded is ' + s1.exp + ' after the fold'); if (s1.name !== 'Easier on my back') fails.push('the line names "' + s1.name + '"');
    if (!s1.safe) fails.push('the back-pain safety line is not shown under the folded card'); if (!s0.safe) fails.push('the back-pain safety line is not shown before a pick'); if (s1.h > 70) fails.push('the folded card is ' + Math.round(s1.h) + ' px tall, not one line');
    if (before.y >= 844) fails.push('after the fold the first exercise top is at ' + Math.round(before.y) + ' px, not inside the first screen (844)'); if (before.scroll !== 0) fails.push('the page scrolled');
    out.push('first exercise top: pick open ' + Math.round(before0.y) + ' px, folded ' + Math.round(before.y) + ' px of 844 (' + Math.round(100 * before.y / 844) + '% down the screen); card ' + Math.round(s0.h) + ' px open, ' + Math.round(s1.h) + ' px folded');
    // reload: the fold holds (the pick was saved by the app)
    await page.reload({ waitUntil: 'load' }); await page.waitForSelector('#vcard'); const s2 = await st(), after = await firstTop(page);
    if (!s2.folded) fails.push('after a reload the card is open again'); if (s2.name !== 'Easier on my back') fails.push('after a reload the line names "' + s2.name + '"'); if (Math.abs(after.y - before.y) > 1) fails.push('after a reload the first exercise sits at ' + Math.round(after.y) + ' px, not ' + Math.round(before.y));
    out.push('after reload: folded ' + s2.folded + ', first exercise ' + Math.round(after.y) + ' px');
    // size, focus ring, and the hidden panel cannot be tabbed into
    const g = await page.evaluate(() => { const b = document.getElementById('vsum'), r = b.getBoundingClientRect(); b.focus(); const cs = getComputedStyle(b); const tabbable = !!document.querySelector('#vpanel button:not([disabled])') && !document.getElementById('vpanel').hasAttribute('inert');
      return { h: r.height, w: r.width, ring: cs.outlineStyle, rw: parseFloat(cs.outlineWidth), focus: document.activeElement === b, tabbable, vis: getComputedStyle(document.getElementById('vpanel')).visibility }; });
    if (g.h < 44) fails.push('the line is ' + g.h + ' px tall'); if (!g.focus) fails.push('the line cannot take focus'); if (g.tabbable) fails.push('folded content can be reached by Tab'); if (g.vis !== 'hidden') fails.push('folded content is not hidden');
    await page.keyboard.press('Tab'); // focus ring is a :focus-visible outline; read it after a keyboard focus
    await page.focus('#vsum'); await page.keyboard.press('Tab'); await page.keyboard.down('Shift'); await page.keyboard.press('Tab'); await page.keyboard.up('Shift');
    const ring = await page.evaluate(() => { const cs = getComputedStyle(document.getElementById('vsum')); return { s: cs.outlineStyle, w: parseFloat(cs.outlineWidth), m: document.getElementById('vsum').matches(':focus-visible') }; });
    if (!ring.m || ring.s === 'none' || ring.w < 2) fails.push('no visible focus ring on the line (' + JSON.stringify(ring) + ')');
    out.push('line ' + Math.round(g.h) + ' px tall, focus ring ' + ring.w + ' px ' + ring.s);
    // a press reopens it
    await page.click('#vsum'); await sleep(500); const s3 = await st(), open = await firstTop(page);
    if (s3.folded || s3.exp !== 'true') fails.push('a press did not reopen the card'); if (open.y < before.y + 100) fails.push('the card reopened but the first exercise did not move down (' + Math.round(open.y) + ')');
    const picked = await page.evaluate(() => document.querySelector('[data-kept="swap"]').getAttribute('aria-pressed')); if (picked !== 'true') fails.push('the earlier pick is not shown as picked when reopened');
    await page.click('[data-kept="minimum"]'); await sleep(500); const s4 = await st(); if (!s4.folded || s4.name !== 'Short version, 20 minutes') fails.push('changing the pick did not fold again with the new name ("' + s4.name + '")');
    out.push('press reopens (first exercise ' + Math.round(open.y) + ' px), a new pick folds again naming "' + s4.name + '"');
    // motion values and reduced motion
    const mo = await page.evaluate(() => { const p = getComputedStyle(document.getElementById('vpanel')), c = getComputedStyle(document.querySelector('.vchev')); return { p: p.transitionDuration + ' ' + p.transitionTimingFunction, c: c.transitionDuration + ' ' + c.transitionTimingFunction }; });
    if (!/0\.15s.*0\.15s|0\.15s/.test(mo.p) || !/0\.1s/.test(mo.c)) fails.push('motion values are not 150ms / 100ms: ' + JSON.stringify(mo));
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    const rm = await page.evaluate(() => [getComputedStyle(document.getElementById('vpanel')).transitionDuration, getComputedStyle(document.querySelector('.vchev')).transitionDuration]);
    if (rm.some((d) => d.split(',').some((x) => parseFloat(x) !== 0))) fails.push('motion is still on with reduced motion: ' + rm.join(' | ')); out.push('motion ' + mo.p.split(',')[0] + ' / ' + mo.c.split(',')[0] + ', reduced motion ' + rm.join(' | '));
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
    // contrast, light and dark (the line's words, the "Change" word, the chevron)
    for (const scheme of ['light', 'dark']) {
      await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: scheme }]);
      const c = await page.evaluate(() => { const card = getComputedStyle(document.getElementById('vcard')).backgroundColor; return { bg: card, l: getComputedStyle(document.querySelector('.vsum .vl')).color, c: getComputedStyle(document.querySelector('.vsum .vc')).color }; });
      const rl = ratio(rgb(c.l), rgb(c.bg)), rc = ratio(rgb(c.c), rgb(c.bg)); if (rl < 4.5) fails.push(scheme + ': line text contrast ' + rl.toFixed(2)); if (rc < 4.5) fails.push(scheme + ': "Change" contrast ' + rc.toFixed(2));
      out.push(scheme + ' contrast: line ' + rl.toFixed(1) + ':1, Change ' + rc.toFixed(1) + ':1');
    }
  } catch (e) { fails.push(e.message); } finally { await browser.close(); server.close(); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) {} }
  out.forEach((l) => console.log(l)); if (fails.length) { console.log('FAIL ' + fails.join('\nFAIL ')); process.exit(1); } console.log('ok   version card folds to one line after a pick, holds after a reload, reopens on a press');
})();
