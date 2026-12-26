// The files of the page come late, one after the other, as from a phone's own store: each kind of change in My days still sends one line, at once, in Chrome and in Safari's engine (24/12/2026; on 15a3a58 most openings sent nothing).
// And the net under it: a change the page did not note is found within the minute and when he leaves, and until then nothing says "Sent". Made-up sessions, a made-up form; nothing leaves this PC.
// Run: node tests/late.test.js [--at <folder of another version>]   (Safari's engine needs playwright-core with its WebKit; PLAYWRIGHT may be set. Missing = a failure, not a pass)
'use strict';
const path = require('path'), i0 = process.argv.indexOf('--at'); if (i0 > 0) process.env.GYM_AT = path.resolve(process.argv[i0 + 1]);
const assert = require('assert'), K = require('./kit.js'), wait = K.wait, J = JSON.stringify, fails = []; let n = 0, kit, pw; try { pw = require(process.env.PLAYWRIGHT || 'C:/Users/otema/Claude work/Platform/site/node_modules/playwright-core'); } catch (e) { console.log('NOT RUN: playwright-core not found. This is a failure, not a pass.'); process.exit(2); }
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfakefakefake/formResponse', CODE = 'test-code-1234567890', ENTRY = 'entry.987654', SES = J({ handle: 5, dbMax: 50, cableStep: 2.5, dbStep: 5, equipSet1812: 1, sent: {}, sessions: { '2026-12-17': { id: 'session-2026-12-17', date: '2026-12-17', day: 'Day 3: Lift B', kept: 'full', exercises: [{ name: 'Bench press', key: 'bench', sets: [{ n: 0, kg: 40, reps: 8 }] }], cardio: [], body: {} } } }), LINK = J({ u: FORM, e: ENTRY, c: CODE });
// each kind of change, pressed on the page: [name, presses]; a press is what to touch, or { field: value }
const day = (d) => ['[data-go=days]', '[data-e="day:' + d + '"]'], KINDS = [
  ['a time', day(3).concat('[data-e=time]', { tStart: '18:00' }, '[data-e=keeptime]')], ['a name', day(1).concat('[data-e=name]', { dName: 'Legs and sprints' }, '[data-e=keepname]')], ['Undo', ['[data-go=days]', '[data-e=undo]']], ['an exercise more', day(4).concat('[data-e=add]', '[data-e^="see:"]', '[data-e^="take:"]')],
  ['a day more', ['[data-go=days]', '[data-e=addday]', '[data-e="newday:6"]']], ['a day copied', day(3).concat('[data-e=copyday]', '[data-e="copyto:2"]')], ['a day moved', day(1).concat('[data-e=moveday]', '[data-e="moveto:0"]')], ['a day out', day(5).concat('[data-e=dropday]')], ['the programme again', ['[data-go=days]', '[data-e=back16]', '[data-e=yes16]']]];
const press = (p, a) => p.evaluate((x) => { if (typeof x !== 'string') { Object.keys(x).forEach((k) => { const e = document.getElementById(k); e.value = x[k]; e.dispatchEvent(new Event('input', { bubbles: true })); }); return; } const e = document.querySelector(x); if (!e) throw new Error('nothing to press: ' + x); e.click(); }, a);
const ready = (p) => p.waitForFunction(() => window.GU && document.getElementById('stage').innerHTML), until = async (f) => { for (let k = 0; k < 40 && !f(); k++) await wait(25); };

async function round(name, p, posts, bad) {
  const text = () => p.evaluate(() => document.body.innerText), open = async (u) => { await p.goto(kit.base + (u || 'index.html?home=1')); await ready(p); }, settings = async () => { await press(p, '[data-act=settings]'); return p.$eval('#sentLine', (e) => e.innerText); };
  await p.goto(kit.base + 'icon-dumbbell-32.png'); await p.evaluate((a, b) => { localStorage.clear(); localStorage.setItem('ttc-gym-session-v1', a); }, SES); await p.evaluate((b) => localStorage.setItem('ttc-gym-sync-v1', b), LINK);
  for (const [kind, list] of KINDS) { await open(); const was = posts.length; for (const a of list) { await press(p, a); await wait(30); } await until(() => posts.length > was); await wait(150);
    const got = posts.slice(was), want = await p.evaluate(() => window.GD.forPC().t); if (got.length !== 1) bad(name + ', ' + kind + ': ' + got.length + ' lines went, not one'); else if (!got[0].startsWith('GYMPLAN1|' + CODE + '|') || J(JSON.parse(got[0].split('|').slice(2).join('|')).days) !== want) bad(name + ', ' + kind + ': another line than his days: ' + got[0].slice(0, 160)); }
  await open(); const line = await settings(); if (!/^Sent/.test(line)) bad(name + ': everything went, Settings says: ' + line);
  // the net: the press is not noted (its tie is cut on purpose)
  for (const how of ['leaves', 'a minute']) { await open(); const was = posts.length; await p.evaluate((h) => { window.GD.hook.changed = null; window.GD.times(4, h, 60); }, how === 'leaves' ? '19:00' : '19:30'); const s = await settings(); if (/^Sent|was sent/.test(s)) bad(name + ', not noted: Settings says ' + s); assert.strictEqual(posts.length, was);
    await p.evaluate((h) => { if (h === 'leaves') { Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); } else window.__minute(); }, how); await until(() => posts.length > was); await wait(100); if (posts.length !== was + 1) bad(name + ', not noted, ' + how + ': ' + (posts.length - was) + ' lines went'); }
}
const MINUTE = () => { const l = [], S = window.setInterval; window.setInterval = function (f, ms) { if (ms === 60000) l.push(f); return S.apply(window, arguments); }; window.__minute = () => l.forEach((f) => f()); };

(async () => {
  kit = await K.start(); const wk = await pw.webkit.launch({ headless: true });
  try {
    for (const slow of [15, 60]) { kit.slow = slow;
      for (const eng of ['Chrome', 'Safari']) { const name = eng + ', each file ' + slow + ' ms later', posts = [], b = [], bad = (m) => b.push(m), take = (body) => { const v = new URLSearchParams(body || '').get(ENTRY) || ''; if (!/^GYM1\|/.test(v)) posts.push(v); }; let p, end;
        if (eng === 'Chrome') { p = await kit.page({ bad }); await p.evaluateOnNewDocument(MINUTE); await p.setRequestInterception(true); p.on('request', (q) => { const u = q.url(); if (u === FORM) { take(q.postData()); return q.respond({ status: 200, body: 'ok' }); } if (!u.startsWith(kit.base) && !/^(data|blob):/.test(u)) { bad('asked for ' + u); return q.abort(); } q.continue(); }); end = () => p.kitCtx.close(); }
        else { const c = await wk.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); p = await c.newPage(); p.on('pageerror', (e) => bad('page error: ' + e.message)); await p.addInitScript(MINUTE); await p.route((u) => !String(u).startsWith(kit.base), (r) => { const q = r.request(); if (q.url() !== FORM) { bad('asked for ' + q.url()); return r.abort(); } take(q.postData()); return r.fulfill({ status: 200, body: 'ok' }); }); end = () => c.close(); }
        try { await round(name, p, posts, bad); } catch (e) { bad(name + ': STOPPED ' + String(e.stack).split('\n').slice(0, 4).join(' ')); } await end(); if (b.length) fails.push(...b); else { n++; console.log('ok   ' + name + ': ' + KINDS.length + ' kinds of change, one line each, at once; and what was not noted is found'); } } }
  } finally { await wk.close(); await kit.stop(); }
  console.log(n + ' passed' + (fails.length ? ', ' + fails.length + ' FAILED:\n' + fails.join('\n') : '')); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.log(e.stack); process.exit(2); });
