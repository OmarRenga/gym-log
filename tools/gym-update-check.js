// Release check for the Gym log site: an OLD installed copy must pick up the NEW files.
// Run: node tools/gym-update-check.js [--old <commit>] [--max-opens N] [--no-fix-wait]
// It installs the old commit (default c379dde, the November copy on Omar's phone) in a hidden Chrome with its own temp profile,
// lets the old worker install, then swaps the served files to this folder's files (what is about to be released) and counts
// how many page opens it takes to show the new front page / session page. Files are served with max-age=600, as GitHub Pages does.
// Exit 0 = new version shown within --max-opens (default 1: the first open after the release). Exit 1 = FAIL (loud). Exit 2 = not run (also a failure).
// Needs puppeteer-core and Chrome (PUPPETEER_DIR / CHROME may be set; defaults are this PC's). Headless: nothing appears on screen.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const OLD = arg('old', 'c379dde'), MAX = +arg('max-opens', 1), HARD = 5;
const PUP = process.env.PUPPETEER_DIR || 'C:/Users/otema/.ttc/dev/tools/clicktest/node_modules', CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const die = (m, c) => { console.log('\n*** GYM UPDATE CHECK: ' + m + ' ***'); process.exit(c); };
let puppeteer; try { puppeteer = require(path.join(PUP, 'puppeteer-core')); } catch (e) { die('NOT RUN: puppeteer-core not found in ' + PUP + '. This is a failure, not a pass.', 2); }
if (!fs.existsSync(CHROME)) die('NOT RUN: Chrome not found at ' + CHROME + '. This is a failure, not a pass.', 2);
// The files are never a list typed here: the old ones are all files of the old commit, the new ones all files of the site in this folder (what git keeps, without tests and tools).
const git = (a, o) => cp.execFileSync('git', a, Object.assign({ cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1e8 }, o));
const SITE = (l) => String(l).split(/\r?\n/).filter((f) => f && !/^(tests|tools)\//.test(f) && !/\.md$|^\./.test(f));
const site = fs.mkdtempSync(path.join(os.tmpdir(), 'gymsite-')), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'gymprof-'));
const clear = () => fs.readdirSync(site).forEach((f) => fs.rmSync(path.join(site, f), { recursive: true, force: true }));
const put = (f, body) => { fs.mkdirSync(path.dirname(path.join(site, f)), { recursive: true }); fs.writeFileSync(path.join(site, f), body); };
function putOld() { clear(); SITE(git(['ls-tree', '-r', '--name-only', OLD])).forEach((f) => put(f, git(['show', OLD + ':' + f]))); }
function putNew() { clear(); SITE(git(['ls-files', '--cached', '--others', '--exclude-standard'])).forEach((f) => { if (fs.existsSync(path.join(ROOT, f))) put(f, fs.readFileSync(path.join(ROOT, f))); }); }
const MIME = { '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'), p = path.join(site, u);
  if (!p.startsWith(site)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); r.end(b); }); });
const tmo = (p, ms, v) => Promise.race([p, new Promise((r) => setTimeout(() => r(v), ms))]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NEWV = +(fs.readFileSync(path.join(ROOT, 'ui.js'), 'utf8').match(/GU = \{ v: ([\d.]+)/) || [])[1];   // the number inside the new page, so any two versions can be told apart
if (!NEWV) die('NOT RUN: no version number found in ui.js.', 2);
// The phone's files are public. The rules in gym-plan.js come from the computer, where comments hold his words and once held a name: the file on the phone may hold no comment at all (24/12/2026)
function commentIn(src) {
  let q = '', last = ''; for (let i = 0; i < src.length; i++) { const c = src[i], two = src.substr(i, 2);
    if (q) { if (c === '\\') i++; else if (q === '/' && c === '[') q = '['; else if (q === '[' && c === ']') q = '/'; else if (c === q && q !== '[') { q = ''; last = 'x'; } continue; }
    if (two === '/*' || two === '//') return { line: src.slice(0, i).split('\n').length, text: src.substr(i, 60).split('\n')[0] };
    if (c === "'" || c === '"' || c === '`') q = c; else if (c === '/' && !/[\w$)\]]/.test(last)) q = '/'; if (!/\s/.test(c)) last = c; } return null; }
{ const c = commentIn(fs.readFileSync(path.join(ROOT, 'gym-plan.js'), 'utf8')); if (c) die('FAIL: gym-plan.js holds a comment on line ' + c.line + ' ("' + c.text + '..."). It is a public file: make it again with "node tools/gym-plan.js" in the app\'s folder.', 1); }
const isNew = (page) => tmo(page.evaluate((v) => !!document.getElementById('stage') && !!document.getElementById('stage').innerHTML && !!window.GU && window.GU.v === v, NEWV).catch(() => undefined), 5000, undefined);
(async () => {
  try { cp.execFileSync('git', ['cat-file', '-e', OLD + ':sw.js'], { cwd: ROOT, stdio: 'ignore' }); } catch (e) { die('NOT RUN: old commit ' + OLD + ' not found in this repository.', 2); }
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: prof, args: ['--no-first-run', '--window-position=-3000,-3000'] });
  let result = 0;
  try {
    putOld();
    let page = await browser.newPage(); await page.goto(base, { waitUntil: 'networkidle0' });
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await sleep(1500);
    const was = await isNew(page); if (was) die('The OLD copy (' + OLD + ') already looks new; the check cannot tell them apart.', 2);
    const sw0 = await page.evaluate(() => fetch('sw.js').then((r) => r.text())).catch(() => ''); await page.close();
    console.log('Old copy ' + OLD + ' installed (its sw.js: ' + ((sw0.match(/gym-log-v[\d.]+/) || ['?'])[0]) + '). Swapping the served files to the new release.');
    putNew();
    let shown = 0, log = [];
    for (let i = 1; i <= HARD && !shown; i++) {
      page = await browser.newPage(); await page.goto(base, { waitUntil: 'load', timeout: 15000 }).catch(() => {}); let n = false; for (let t = 0; t < 20 && !n; t++) { await sleep(1000); n = !!(await isNew(page)); } // settle: up to 20 s for the worker update, takeover and reload const cache = await tmo(page.evaluate(() => caches.keys().then((k) => k.join(','))).catch(() => '?'), 5000, '?');
      const cache = await tmo(page.evaluate(() => caches.keys().then((k) => k.join(','))).catch(() => '?'), 5000, '?'); log.push('open ' + i + ': ' + (n ? 'NEW' : 'old') + ' (url ' + new URL(page.url()).pathname + ', caches ' + cache + ')'); console.log(log[log.length - 1]);
      if (n) shown = i; await tmo(page.close().catch(() => {}), 5000);
    }
    if (!shown) { console.log('OPENS NEEDED: more than ' + HARD + ' (sticks)'); die('FAIL: an installed old copy never showed the new version.', 1); }
    console.log('OPENS NEEDED: ' + shown);
    if (shown > MAX) die('FAIL: an installed old copy needed ' + shown + ' opens (allowed ' + MAX + ').', 1);
    console.log('\nGYM UPDATE CHECK PASSED: an installed copy of ' + OLD + ' shows the new version after ' + shown + ' open(s).');
  } catch (e) { console.log(e.stack || e); result = 2; } finally { await browser.close().catch(() => {}); server.close(); try { fs.rmSync(site, { recursive: true, force: true }); fs.rmSync(prof, { recursive: true, force: true }); } catch (e) {} }
  if (result) die('NOT RUN to the end (see error). This is a failure, not a pass.', 2);
})();
