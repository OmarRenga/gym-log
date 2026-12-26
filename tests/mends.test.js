// Faults a fresh check found in the joined version on 24/12/2026, each kept as a test: the fuller copy of a day is kept aside when a session gets shorter; only what stands in the file is marked as sent;
// a window that comes late shows what is saved, so its next press takes nothing out; the lines about sending claim nothing the phone cannot know; an old gym-fill.js beside the new pages stops the app.
// Made-up sessions only; nothing leaves this PC.   Run: node tests/mends.test.js
'use strict';
const assert = require('assert'), K = require('./kit.js'), wait = K.wait, fails = []; let n = 0; const ok = (m) => { n++; console.log('ok   ' + m); }, bad = (m) => fails.push(m);
const D = '2026-12-31', DAY = 'index.html?d=' + D + '&s=1', sets = (r) => (r ? r.exercises.reduce((q, e) => q + e.sets.length, 0) : 0);
const pad = async (p) => { for (let i = 0; i < 3 && await p.$('#sheet:not([hidden]) .keys'); i++) { await p.tap('[data-key="9"]'); await p.tap('[data-pok="1"]'); } };
const tick = async (p) => { await p.tap('.row.next .tick'); await pad(p); await wait(380); }, untick = async (p) => { await p.tap('.row.done:not(.run) .tick'); await wait(40); };
const J2 = JSON.stringify, store = async (p) => JSON.parse(await p.get()), line = (p) => p.evaluate(() => document.getElementById('sentLine').innerText), settings = async (p) => { await p.go('index.html?home=1'); await p.tap('[data-act=settings]'); };
const part = async (name, fn) => { try { await fn(); ok(name); } catch (e) { bad(name + '\n       ' + String(e.message || e).slice(0, 700)); } };
(async () => {
  const kit = await K.start(); try {
    const a = await kit.page({ bad, now: D + 'T16:00:00' }), b = await kit.page({ bad, now: D + 'T16:00:00', ctx: a.kitCtx });
    [a, b].forEach((p) => { const go = p.go; p.go = async (u) => { await p.bringToFront(); await go(u); }; });   // he opens a page in the window he is looking at

    await part('a session that gets shorter keeps its fuller copy, one for each day, and only the last 30', async () => {
      const other = Array.from({ length: 30 }, (_, i) => ({ date: '2026-11-' + String(i + 1).padStart(2, '0'), exercises: [{ name: 'Back squat', key: 'squat', sets: [{ n: 0, kg: 60, reps: 5 }] }] }));
      await a.seed({ sessions: {}, sent: {}, older: other }); await a.go(DAY); for (let i = 0; i < 4; i++) await tick(a); const four = (await store(a)).sessions[D]; assert.strictEqual(sets(four), 4); assert.deepStrictEqual((await store(a)).older, other, 'a longer save keeps nothing aside');
      await untick(a); let s = await store(a); assert.strictEqual(sets(s.sessions[D]), 3); assert.deepStrictEqual(s.older.filter((o) => o.date === D), [four]); assert.strictEqual(s.older.length, 30); assert.deepStrictEqual(s.older.slice(0, 29), other.slice(1));
      await untick(a); s = await store(a); assert.strictEqual(sets(s.sessions[D]), 2); assert.deepStrictEqual(s.older.filter((o) => o.date === D), [four], 'the fullest copy stays, not the last one'); for (let i = 0; i < 3; i++) await tick(a); s = await store(a); assert.strictEqual(sets(s.sessions[D]), 5); await untick(a); s = await store(a); assert.deepStrictEqual(s.older.filter((o) => o.date === D).map(sets), [5]);
      // runs that version 21 saved as done: one taken back
      const M = '2026-12-28', run = { id: 'session-' + M, date: M, day: 'Day 1: Lift A', week: 1, kept: 'full', source: 'Phone', painAfter: 1, tests: {}, exercises: [{ name: 'Back squat', key: 'squat', sets: [{ n: 0, kg: 60, reps: 5 }] }], cardio: [], runs: { step: 'S1', runs: 5, dist: '60 m', effort: '70%', rest: 'Walk back', done: true, secs: [11.5, '', '', '', ''], shoes: ['shoes', 'shoes', 'shoes', 'shoes', 'shoes'], tight: 'no', swap: '', pain: '', level: 0 } };
      await a.seed({ sessions: { [M]: run }, sent: {} }); await a.go('index.html?d=' + M + '&s=1'); await a.tap('.row.run.done .tick'); await wait(40); s = await store(a); assert.strictEqual(s.sessions[M].runs.done, false); assert.deepStrictEqual(s.older, [run], 'the finished runs are kept aside');
    });

    // version 24: only the window touched last writes (rule 4), so the other one has to be opened again first; the test of version 22 let both write
    await part('"Send by hand" marks a day only when the file holds it as it is now, through the share sheet and through a download', async () => {
      const share = () => b.evaluate(() => { window.__files = []; navigator.canShare = () => true; navigator.share = (o) => new Promise((res) => { o.files[0].text().then((t) => window.__files.push(t)); window.__shared = res; }); });
      await a.seed(null); await a.go(DAY); await tick(a); await tick(a); await settings(b); assert.strictEqual(await line(b), '1 session is not sent yet.'); await share(); await b.tap('[data-send="1"]'); await wait(60);
      await a.go(DAY); await tick(a); await b.evaluate(() => window.__shared()); await wait(120); let s = await store(a); assert.strictEqual(sets(s.sessions[D]), 3); assert.strictEqual(sets(JSON.parse(await b.evaluate(() => window.__files[0])).sessions[0]), 2); assert(!s.sent[D], 'marked as sent, but the file holds 2 of 3 sets'); await settings(b); assert.strictEqual(await line(b), '1 session is not sent yet.');
      await share(); await b.tap('[data-send="1"]'); await wait(60); await b.evaluate(() => window.__shared()); await wait(120); assert((await store(a)).sent[D], 'not marked, though the file holds it as it is'); assert.strictEqual(await line(b), 'Everything saved was sent, not confirmed by the PC.');
      await a.seed(null); await a.go(DAY); await tick(a); await settings(b); await b.evaluate(() => { navigator.canShare = () => false; HTMLAnchorElement.prototype.click = function () {}; }); await b.tap('[data-send="1"]'); await wait(60); await a.go(DAY); await tick(a); await b.evaluate(() => document.querySelector('[data-given="yes"]').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))); await wait(60); assert(!(await store(a)).sent[D], 'the downloaded file holds 1 of 2 sets');
      // the same in one window: a set ticked after the file was made
      await a.seed(null); await a.go(DAY); await tick(a); await a.evaluate(() => { window.__f = window.GE.fileOf(); }); await tick(a); await a.evaluate(() => window.GE.markSent(window.__f.was)); assert(!(await store(a)).sent[D], 'one window: marked, though a set came after the file'); await a.evaluate(() => window.GE.markSent(window.GE.fileOf().was)); assert((await store(a)).sent[D]);
    });

    await part('a window that comes late writes nothing and says so, also with the number pad left open; one press there shows what is saved, and its next press adds a set', async () => {
      for (const how of ['tick', 'finish', 'rest', 'pad']) {
        await a.seed(null); await b.go(DAY); const had = how === 'tick' || how === 'pad' ? 0 : 1; if (had) await tick(b); if (how === 'pad') await b.tap('.row.next [data-num]'); await a.go(DAY); for (let i = 0; i < 3; i++) await tick(a); const want = had + 3, kept = await a.get(); assert.strictEqual(sets(JSON.parse(kept).sessions[D]), want);
        const sel = { tick: '.row.next .tick', finish: '.bar [data-act=finish]', rest: '[data-rest=skip]', pad: '#sheet [data-pok="1"]' }[how]; assert(await b.$(sel), how + ': nothing to press'); await b.waitForSelector('#other', { timeout: 4000 }); await b.evaluate((q) => ['pointerdown', 'click'].forEach((t) => document.querySelector(q).dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true }))), sel); await wait(400);
        assert.strictEqual(await a.get(), kept, how + ': the late window changed the saved session'); assert(/Open in another window\.\s*Press to go on here\./.test(await b.evaluate(() => document.getElementById('other').innerText)));
        await Promise.all([b.waitForNavigation({ waitUntil: 'load' }), b.tap('#other')]); await wait(200); await b.go(DAY); assert.strictEqual(await b.evaluate(() => document.querySelectorAll('.row.done').length), want, how + ': does not show what is saved'); await tick(b); assert.strictEqual(sets((await store(b)).sessions[D]), want + 1, how + ': the next press took a set out or added none'); assert.strictEqual(await b.evaluate(() => document.getElementById('trouble').hidden), true);
      }
    });

    await part('two windows on two days: each day stays, and so do the older copies and the settings beside them', async () => {
      const M = '2026-12-28', O = '2026-12-24', one = { id: 'session-' + O, date: O, exercises: [{ name: 'Back squat', key: 'squat', sets: [{ n: 0, kg: 60, reps: 5 }] }], cardio: [] }, was = { sessions: { [O]: one }, sent: {}, older: [Object.assign({}, one, { painAfter: 1 })], pull: 'Bar row' };
      await a.seed(was); await a.go('index.html?d=' + M + '&s=1'); await b.go(DAY); await tick(b); await tick(b); await a.go('index.html?d=' + M + '&s=1'); await tick(a); const w = await store(a), many = (d) => sets(w.sessions[d]) + ((w.sessions[d].runs || {}).ran || []).filter(Boolean).length; assert.deepStrictEqual([many(D), many(M)], [2, 1]); assert.deepStrictEqual([w.sessions[O], w.older, w.pull], [one, was.older, 'Bar row']);
    });

    await part('nothing saved, and everything sent: the lines say no more than the phone knows', async () => {
      await a.seed(null); await settings(a); assert.strictEqual(await line(a), 'Nothing is saved on this phone yet.'); await a.go(DAY); await tick(a); const s = await store(a); s.sent[D] = '2026-12-31T17:00:00.000Z'; await a.seed(s); await settings(a); assert.strictEqual(await line(a), 'Everything saved was sent, not confirmed by the PC.');
      await a.seed(s, { 'ttc-gym-sync-v1': JSON.stringify({ u: 'https://docs.google.com/forms/d/e/madeup/formResponse', e: 'entry.1', c: 'madeupcode12' }) }); await a.setRequestInterception(true); a.on('request', (q) => (/docs\.google/.test(q.url()) ? q.respond({ status: 200, body: '' }) : q.continue())); await a.go(DAY); await a.tap('.bar [data-act=finish]'); if (await a.$('[data-fin=no]')) await a.tap('[data-fin=no]');
      for (let i = 0; i < 8 && !(await a.$('[data-q=done]')); i++) await a.tap((await a.$('[data-q=next]')) ? '[data-q=next]' : '[data-q^="pain:2"]'); assert(/Kept on this phone\. It goes to the computer by itself; the Gym page there shows if it arrived\./.test(await a.$eval('.finish', (e) => e.innerText)), await a.$eval('.finish', (e) => e.innerText)); (await a.evaluate(K.audit)).forEach((x) => { throw new Error('the end screen: ' + x); });
    });

    await part('an old gym-fill.js beside the new pages stops the app and touches nothing', async () => {
      const fs = require('fs'), path = require('path'), mix = {}; fs.readdirSync(K.ROOT).filter((f) => /\.(html|js|css|webmanifest|png|svg)$/.test(f)).forEach((f) => { mix['/' + f] = fs.readFileSync(path.join(K.ROOT, f)); }); const was = JSON.stringify({ sessions: { [D]: { id: 'session-' + D, date: D, exercises: [{ name: 'Back squat', key: 'squat', sets: [{ n: 0, kg: 60, reps: 5 }] }], cardio: [] } }, sent: {} });
      const c = await kit.page({ bad: () => {}, now: '2027-01-18T16:00:00' }); await c.seed(was); mix['/gym-fill.js'] = K.oldFiles()['/gym-fill.js']; kit.old = mix; await c.goto(kit.base + 'index.html', { waitUntil: 'load' }); await wait(150); kit.old = null; assert(/not all arrived/.test(await c.evaluate(() => document.body.innerText)), await c.evaluate(() => document.body.innerText.slice(0, 200))); assert.strictEqual(await c.get(), was);
    });
    await part('an update in the middle of a day keeps his ticks, a weight typed and not ticked, and the rest that runs (from 22, 23, 24, 24.1 and 25)', async () => {
      const D3 = '2026-12-24', see = (p) => p.evaluate(() => { const g = window.GE, s = g.st.days[g.st.date] || g.get(g.st.date); return { screen: g.st.screen, kept: s.kept, end: g.st.rest && g.st.rest.end, sets: s.steps.map((x) => x.sets.map((z) => [!!z.done, z.kg, z.v])) }; }), type = async (p, q, d) => { await p.tap(q); for (const c of d) await p.tap('[data-key="' + c + '"]'); };
      for (const [at, v] of [['b1cf847', 22], ['897ef92', 23], ['c9a2ca6', 24], ['046b673', 24.1], ['1cfd12b', 25]]) { const p = await kit.page({ bad, now: D3 + 'T16:00:00' }); await p.bringToFront(); kit.old = K.oldFiles(at); await p.seed({ handle: 5, dbMax: 50, cableStep: 2.5, dbStep: 5, equipSet1812: 1, sent: {}, sessions: {} }); await p.goto(kit.base + 'index.html?d=' + D3 + '&s=1', { waitUntil: 'load' }); await p.waitForFunction((n2) => window.GU && window.GU.v === n2, {}, v);
        const q = await p.evaluate(() => [...document.querySelectorAll('[data-num$=":kg"]')].map((b2) => b2.dataset.num)); await type(p, '[data-num="' + q[0] + '"]', '42'); await p.tap('[data-pok="1"]'); await wait(400); await type(p, '[data-num="' + q[4] + '"]', '17'); await p.tap('[data-pok="0"]'); const was = await see(p); assert(was.end && J2(was).includes('42') && J2(was).includes('17') && J2(was).includes('true'), J2(was)); kit.old = null; await p.go('index.html'); assert.deepStrictEqual(await see(p), was, 'from version ' + v); await p.kitCtx.close(); }
    });
  } catch (e) { bad('STOPPED ' + (e.stack || e).toString().slice(0, 1500)); } finally { await kit.stop(); }
  console.log(fails.length ? 'FAILED ' + fails.length + '\n' + fails.join('\n') : n + ' passed'); process.exit(fails.length ? 1 : 0);
})();
