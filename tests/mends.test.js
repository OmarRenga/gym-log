// Faults a fresh check found in the joined version on 24/12/2026, each kept as a test: the fuller copy of a day is kept aside when a session gets shorter; only what stands in the file is marked as sent;
// a window that comes late shows what is saved, so its next press takes nothing out; the lines about sending claim nothing the phone cannot know; an old gym-fill.js beside the new pages stops the app.
// Made-up sessions only; nothing leaves this PC.   Run: node tests/mends.test.js
'use strict';
const assert = require('assert'), K = require('./kit.js'), wait = K.wait, fails = []; let n = 0; const ok = (m) => { n++; console.log('ok   ' + m); }, bad = (m) => fails.push(m);
const D = '2026-12-31', DAY = 'index.html?d=' + D + '&s=1', sets = (r) => (r ? r.exercises.reduce((q, e) => q + e.sets.length, 0) : 0);
const pad = async (p) => { for (let i = 0; i < 3 && await p.$('#sheet:not([hidden]) .keys'); i++) { await p.tap('[data-key="9"]'); await p.tap('[data-pok="1"]'); } };
const tick = async (p) => { await p.tap('.row.next .tick'); await pad(p); await wait(380); }, untick = async (p) => { await p.tap('.row.done:not(.run) .tick'); await wait(40); };
const store = async (p) => JSON.parse(await p.get()), line = (p) => p.evaluate(() => document.getElementById('sentLine').innerText), settings = async (p) => { await p.go('index.html?home=1'); await p.tap('[data-act=settings]'); };
const part = async (name, fn) => { try { await fn(); ok(name); } catch (e) { bad(name + '\n       ' + String(e.message || e).slice(0, 700)); } };
(async () => {
  const kit = await K.start(); try {
    const a = await kit.page({ bad, now: D + 'T16:00:00' }), b = await kit.page({ bad, now: D + 'T16:00:00', ctx: a.kitCtx });

    await part('a session that gets shorter keeps its fuller copy, one for each day, and only the last 30', async () => {
      const other = Array.from({ length: 30 }, (_, i) => ({ date: '2026-11-' + String(i + 1).padStart(2, '0'), exercises: [{ name: 'Back squat', key: 'squat', sets: [{ n: 0, kg: 60, reps: 5 }] }] }));
      await a.seed({ sessions: {}, sent: {}, older: other }); await a.go(DAY); for (let i = 0; i < 4; i++) await tick(a); const four = (await store(a)).sessions[D]; assert.strictEqual(sets(four), 4); assert.deepStrictEqual((await store(a)).older, other, 'a longer save keeps nothing aside');
      await untick(a); let s = await store(a); assert.strictEqual(sets(s.sessions[D]), 3); assert.deepStrictEqual(s.older.filter((o) => o.date === D), [four]); assert.strictEqual(s.older.length, 30); assert.deepStrictEqual(s.older.slice(0, 29), other.slice(1));
      await untick(a); s = await store(a); assert.strictEqual(sets(s.sessions[D]), 2); assert.deepStrictEqual(s.older.filter((o) => o.date === D), [four], 'the fullest copy stays, not the last one'); for (let i = 0; i < 3; i++) await tick(a); s = await store(a); assert.strictEqual(sets(s.sessions[D]), 5); await untick(a); s = await store(a); assert.deepStrictEqual(s.older.filter((o) => o.date === D).map(sets), [5]);
      // runs that version 21 saved as done: one taken back
      const M = '2026-12-28', run = { id: 'session-' + M, date: M, day: 'Day 1: Lift A', week: 1, kept: 'full', source: 'Phone', painAfter: 1, tests: {}, exercises: [{ name: 'Back squat', key: 'squat', sets: [{ n: 0, kg: 60, reps: 5 }] }], cardio: [], runs: { step: 'S1', runs: 5, dist: '60 m', effort: '70%', rest: 'Walk back', done: true, secs: [11.5, '', '', '', ''], shoes: ['shoes', 'shoes', 'shoes', 'shoes', 'shoes'], tight: 'no', swap: '', pain: '', level: 0 } };
      await a.seed({ sessions: { [M]: run }, sent: {} }); await a.go('index.html?d=' + M + '&s=1'); await a.tap('.row.run.done .tick'); await wait(40); s = await store(a); assert.strictEqual(s.sessions[M].runs.done, false); assert.deepStrictEqual(s.older, [run], 'the finished runs are kept aside');
    });

    await part('"Send by hand" marks a day only when the file holds it as it is now, through the share sheet and through a download', async () => {
      await a.seed(null); await a.go(DAY); await tick(a); await tick(a); await settings(b); assert.strictEqual(await line(b), '1 session is not sent yet.');
      await b.evaluate(() => { window.__files = []; navigator.canShare = () => true; navigator.share = (o) => new Promise((res) => { o.files[0].text().then((t) => window.__files.push(t)); window.__shared = res; }); }); await b.tap('[data-send="1"]'); await wait(60);
      await tick(a); await b.evaluate(() => window.__shared()); await wait(120); let s = await store(a); assert.strictEqual(sets(s.sessions[D]), 3); assert.strictEqual(sets(JSON.parse(await b.evaluate(() => window.__files[0])).sessions[0]), 2); assert(!s.sent[D], 'marked as sent, but the file holds 2 of 3 sets'); assert.strictEqual(await line(b), '1 session is not sent yet.');
      await b.tap('[data-send="1"]'); await wait(60); await b.evaluate(() => window.__shared()); await wait(120); assert((await store(a)).sent[D], 'not marked, though the file holds it as it is'); assert.strictEqual(await line(b), 'Everything saved was sent, not confirmed by the PC.');
      await a.seed(null); await a.go(DAY); await tick(a); await settings(b); await b.evaluate(() => { navigator.canShare = () => false; HTMLAnchorElement.prototype.click = function () {}; }); await b.tap('[data-send="1"]'); await wait(60); await tick(a); await b.tap('[data-given="yes"]'); await wait(60); assert(!(await store(a)).sent[D], 'the downloaded file holds 1 of 2 sets'); assert.strictEqual(await line(b), '1 session is not sent yet.');
    });

    await part('a window that comes late shows what is saved and says so; its next press adds a set and takes none out', async () => {
      for (const how of ['tick', 'finish', 'rest']) {
        await a.seed(null); await a.go(DAY); await b.go(DAY); await wait(60); if (how !== 'tick') { await tick(b); await a.go(DAY); } const had = how === 'tick' ? 0 : 1; for (let i = 0; i < 3; i++) await tick(a); const want = had + 3; assert.strictEqual(sets((await store(a)).sessions[D]), want);
        if (how === 'tick') { await b.tap('.row.next .tick'); await pad(b); } else if (how === 'finish') { await b.evaluate(() => { const g = window.GE, s = g.get(g.st.date); s.pain = 4; }); await b.tap('.bar [data-act=finish]'); if (await b.$('[data-fin=no]')) await b.tap('[data-fin=no]'); } else { await b.evaluate(() => { const g = window.GE, s = g.get(g.st.date); s.pain = 4; }); await b.tap('[data-rest=skip]'); }
        await wait(400); assert.strictEqual(sets((await store(a)).sessions[D]), want, how + ': the late window changed the saved session'); const seen = await b.evaluate(() => [document.querySelectorAll('.row.done').length, document.getElementById('trouble').hidden ? '' : document.getElementById('trouble').innerText, window.GE.st.screen]); assert.strictEqual(seen[0], want, how + ': the late window shows ' + seen[0] + ' of ' + want + ' saved sets'); assert(/another window/.test(seen[1]), how + ': not said: ' + seen[1]); assert.strictEqual(seen[2], 'session');
        await tick(b); assert.strictEqual(sets((await store(a)).sessions[D]), want + 1, how + ': the next press took a set out or added none'); assert.strictEqual(await b.evaluate(() => document.getElementById('trouble').hidden), true);
      }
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
  } catch (e) { bad('STOPPED ' + (e.stack || e).toString().slice(0, 1500)); } finally { await kit.stop(); }
  console.log(fails.length ? 'FAILED ' + fails.length + '\n' + fails.join('\n') : n + ' passed'); process.exit(fails.length ? 1 : 0);
})();
