// Shared by the browser tests: a small server whose files can be swapped (old version, new version), a hidden Chrome, a fixed clock, and a fake form address (nothing leaves this PC).
// All sessions here are made up. Needs puppeteer-core and Chrome: PUPPETEER_DIR and CHROME may be set. A missing one is a failure, not a pass.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.resolve(process.env.GYM_AT || path.join(__dirname, '..')), PUP = process.env.PUPPETEER_DIR || 'C:/Users/otema/.ttc/dev/tools/clicktest/node_modules', CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let puppeteer; try { puppeteer = require(path.join(PUP, 'puppeteer-core')); } catch (e) { console.log('NOT RUN: puppeteer-core not found in ' + PUP + '. This is a failure, not a pass.'); process.exit(2); }
if (!fs.existsSync(CHROME)) { console.log('NOT RUN: Chrome not found at ' + CHROME + '. This is a failure, not a pass.'); process.exit(2); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const V18 = 'b4b43d4', PHONE = 'b1cf847';   // version 18, and version 22, on his phone since 24/12/2026
// every file of an older version, those in its folders too. Its offline copy asks for each file of its own list: with one missing it is never installed, and a test would only wait, so that is said at once
function oldFiles(at) { at = at || V18; const o = {}, git = (a, more) => cp.execFileSync('git', a, Object.assign({ cwd: path.join(__dirname, '..'), maxBuffer: 1e8, windowsHide: true }, more)); git(['ls-tree', '-r', '--name-only', at], { encoding: 'utf8' }).split('\n').filter((f) => /\.(html|js|json|css|json|webmanifest|png|svg)$/.test(f) && !/^(tests|tools)\//.test(f)).forEach((f) => { o['/' + f] = git(['show', at + ':' + f]); }); const no = lacking(o); if (no.length) throw new Error(at + ' cannot be installed in this test, files are missing: ' + no.join(', ')); return o; }
function lacking(o) { const l = String(o['/sw.js'] || '').match(/FILES = \[(.*)\]/); return l ? l[1].match(/'[^']+'/g).map((x) => '/' + x.slice(1, -1).replace(/^\.\//, '')).map((x) => (x === '/' ? '/index.html' : x)).filter((x) => !o[x]) : ['/sw.js, or its list of files']; }
async function start() {
  const kit = { old: null, down: false, asked: [], slow: 0 }; let nth = 0;   // slow: each script of a page comes that many ms after the one before it
  const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'); kit.asked.push(u); if (/\.html$/.test(u)) nth = 0; const late = kit.slow && /\.js$/.test(u) ? kit.slow * ++nth : 0; if (kit.down) return q.socket.destroy();
    const send = (b) => { r.writeHead(200, { 'Content-Type': MIME[path.extname(u)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); r.end(b); }, no = () => { r.writeHead(404); r.end(); };
    if (kit.old) return kit.old[u] ? send(kit.old[u]) : no(); const p = path.join(ROOT, u); if (!p.startsWith(ROOT)) return no(); fs.readFile(p, (e, b) => setTimeout(() => (e ? no() : send(b)), late)); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); kit.base = 'http://127.0.0.1:' + server.address().port + '/';
  kit.prof = fs.mkdtempSync(path.join(os.tmpdir(), 'gymtest-')); kit.browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: kit.prof, args: ['--no-first-run', '--window-position=-32000,-32000', '--disable-extensions', '--mute-audio'] });
  kit.stop = async () => { await kit.browser.close().catch(() => {}); server.close(); try { fs.rmSync(kit.prof, { recursive: true, force: true, maxRetries: 5 }); } catch (e) {} };
  // a page of an iPhone's size, with its clock set to `now` ('2026-12-24T16:00:00') and running from there; bad = where faults go
  kit.page = async (o) => {
    const ctx = o.ctx || await kit.browser.createBrowserContext(), page = await ctx.newPage(); page.kitCtx = ctx; await page.setViewport(o.small ? { width: 360, height: 640, isMobile: true, hasTouch: true } : { width: 390, height: 844, isMobile: true, hasTouch: true });
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: o.dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: o.glide ? 'no-preference' : 'reduce' }]);
    page.on('pageerror', (e) => o.bad('page error: ' + e.message)); page.on('dialog', (d) => { o.bad('a pop-up: ' + d.message()); d.accept(); });
    if (!o.worker) await page.setCacheEnabled(false);
    if (!o.worker) await page.evaluateOnNewDocument(() => { const none = { register: () => Promise.reject(new Error('off in this test')), addEventListener() {}, controller: null }; Object.defineProperty(navigator, 'serviceWorker', { get: () => none }); });
    if (o.now) await page.evaluateOnNewDocument((t) => { const D = Date, k = 'kit-clock'; let off = 0; try { off = Number(sessionStorage.getItem(k)); } catch (e) {} if (!off) { off = new D(t).getTime() - D.now(); try { sessionStorage.setItem(k, off); } catch (e) {} } window.__clock = (t2) => { off = new D(t2).getTime() - D.now(); sessionStorage.setItem(k, off); };
      const F = function (...a) { if (!(this instanceof F)) return new D(D.now() + off).toString(); return a.length ? new D(...a) : new D(D.now() + off); }; F.prototype = D.prototype; F.now = () => D.now() + off; F.parse = D.parse; F.UTC = D.UTC; window.Date = F; }, o.now);
    page.go = async (u) => { await page.goto(kit.base + (u || ''), { waitUntil: 'load' }); if (!kit.old && !/icon-/.test(u || '')) await page.waitForFunction(() => !/gym-session/.test(location.pathname) && (window.GU || (window.FX && window.FX.ready)) && document.getElementById('stage').innerHTML, { timeout: 8000 }); }; page.get = (k) => page.evaluate((q) => localStorage.getItem(q), k || 'ttc-gym-session-v1'); page.seed = async (s, more) => { await page.go('icon-dumbbell-32.png'); await page.evaluate((a, b) => { localStorage.clear(); if (a) localStorage.setItem('ttc-gym-session-v1', a); Object.keys(b || {}).forEach((k) => localStorage.setItem(k, b[k])); }, s && (typeof s === 'string' ? s : JSON.stringify(s)), more); };
    page.ses = () => page.evaluate(() => { const g = window.GE; return JSON.parse(JSON.stringify(g.get(g.st.date))); });
    page.tap = async (sel) => { const ok = await page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel); if (!ok) throw new Error('nothing to press: ' + sel); await wait(20); };
    return page;
  };
  return kit;
}
// what is wrong with the screen as it stands: small targets, sideways overflow, faint text, wrong font or colour, cut-off words.
// A button that is switched off has to be seen too, by 2.5 to 1 and not 4.5 (WCAG 2.2, 1.4.3 asks nothing of it), its arrow as well. The list "What I changed" in Food (class whole) may hold long lines: he needs every gram of the old numbers to go back; the other rules count there as everywhere
function audit() {
  const out = [], W = innerWidth, H = innerHeight, rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number), lum = (c) => { const a = c.slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; };
  const bgOf = (e) => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] === 1) return c; } return [255, 255, 255]; };
  if (document.documentElement.scrollWidth > W + 1) out.push('page is wider than the phone: ' + document.documentElement.scrollWidth);
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0 && r.left < W && getComputedStyle(e).visibility !== 'hidden' && !e.closest('.sr'); };
  document.querySelectorAll('button').forEach((b) => { if (!vis(b)) return; const r = b.getBoundingClientRect(), n = (b.getAttribute('aria-label') || b.textContent).trim(); if (r.height < 43.5 || r.width < 43.5) out.push('small target ' + Math.round(r.width) + 'x' + Math.round(r.height) + ': ' + n); if (!n) out.push('button with no name'); if (r.left < -1 || r.right > W + 1) out.push('off the side: ' + n); });
  const far = (fg, bg) => { const a = lum(fg), b = lum(bg); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
  document.querySelectorAll('button:disabled').forEach((b) => { if (!vis(b) || b.textContent.trim()) return; const c = far(rgb(getComputedStyle(b.querySelector('svg') || b).color), bgOf(b)); if (c < 2.5) out.push('faint ' + c.toFixed(2) + ', switched off: ' + (b.getAttribute('aria-label') || 'no name')); });
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t; const seen = {};
  while ((t = walk.nextNode())) { const s = t.nodeValue.trim(), e = t.parentElement; if (!s || !e || /SCRIPT|STYLE/.test(e.tagName) || !vis(e)) continue; const cs = getComputedStyle(e), fg = rgb(cs.color), bg = bgOf(e), c = far(fg, bg), px = parseFloat(cs.fontSize), big = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700);
    if (c < (e.closest('button:disabled') ? 2.5 : big ? 3 : 4.5) && fg[3] !== 0) { const k = 'faint ' + c.toFixed(2) + ': ' + s.slice(0, 30); if (!seen[k]) { seen[k] = 1; out.push(k); } } if (px < 12) out.push('tiny text ' + px + ': ' + s.slice(0, 30)); if (/serif/i.test(cs.fontFamily.replace(/sans-serif/gi, '')) || /sitka|georgia/i.test(cs.fontFamily)) out.push('bookish font: ' + s.slice(0, 20));
    const m = Math.max(...fg.slice(0, 3)), n = Math.min(...fg.slice(0, 3)); if (m - n > 60 && fg[0] > fg[1] + 25 && fg[2] > fg[1] + 25) out.push('purple text: ' + s.slice(0, 20));
    if (e.scrollWidth > e.clientWidth + 1 && cs.textOverflow === 'ellipsis' && e.clientWidth) out.push('cut off: ' + s.slice(0, 60)); if (s.length > 95 && !e.closest('#sheet,.whole')) out.push('long text on the screen: ' + s.slice(0, 60)); if (/NaN|\baN\b|undefined|\bnull\b|Infinity|\[object|\d\d:\d\d to (?!\d\d:\d\d\b)/.test(s)) out.push('broken word: ' + s.slice(0, 60)); }
  return out;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = { start, wait, audit, oldFiles, lacking, ROOT, V18, PHONE };
