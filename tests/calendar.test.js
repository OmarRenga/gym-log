// His days reach the computer, and phone and computer say the same time (version 25, 24/12/2026). Without a browser and without the network: the real files in a stand-in phone, a made-up form, and the computer's own
// two files (public/training.js and lib/trainingplan.js of the app). Made-up days only. Run: node tests/calendar.test.js [--pc <the app's folder "app">] [--runs 300]
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..'), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const PC = path.resolve(arg('pc', process.env.GYM_PC || 'C:/Users/otema/.ttc/app')); if (!fs.existsSync(path.join(PC, 'lib/trainingplan.js'))) { console.log('NOT RUN: ' + PC + ' has no lib/trainingplan.js; give the app with the computer\'s part: --pc <folder>. This is a failure, not a pass.'); process.exit(2); }
const T = require(path.join(PC, 'public/training.js')), P = require(path.join(PC, 'lib/trainingplan.js')), J = JSON.stringify, C = (x) => JSON.parse(J(x)), CODE = 'test-code-1234567890';
const SRC = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="([\w-]+\.js)"/g)].map((m) => m[1]).filter((f) => /^(gym-plan|gym-fill|sync|exercises|days)\.js$/.test(f)).map((f) => new vm.Script(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f }));
let n = 0; const fails = [], t = async (name, fn) => { try { await fn(); n++; console.log('ok   ' + name); } catch (e) { fails.push(name + '\n     ' + String(e.stack).split('\n').slice(0, 5).join('\n     ')); } }, calm = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)); };
// a phone: { store, now, net (is there a signal), form (what the made-up form got) }
function phone(now, link) {
  const p = { store: {}, now: new Date(now).getTime(), net: true, form: [], limit: 0, at: (x) => { p.now = new Date(x).getTime(); } }; if (link !== false) p.store['ttc-gym-sync-v1'] = J({ u: 'https://docs.google.com/forms/d/e/fake/formResponse', e: 'entry.1', c: CODE });
  p.open = () => { const ev = {}, every = []; const D = Date, F = function (...a) { return a.length ? new D(...a) : new D(p.now); }; F.prototype = D.prototype; F.now = () => p.now; F.parse = D.parse; F.UTC = D.UTC;
    const ls = { getItem: (k) => (k in p.store ? p.store[k] : null), setItem: (k, v) => { if (p.limit && J(p.store).length + String(v).length > p.limit) throw new Error('full'); p.store[k] = String(v); }, removeItem: (k) => { delete p.store[k]; } };
    const w = { localStorage: ls, Date: F, console, URLSearchParams, Promise, location: { hash: '', pathname: '/', search: '' }, history: { replaceState() {} }, atob: (s) => Buffer.from(s, 'base64').toString('binary'), setTimeout: (f) => setImmediate(f), setInterval: (f) => { every.push(f); }, addEventListener: (k, f) => { (ev[k] = ev[k] || []).push(f); },
      fetch: (u, o) => (p.net ? (p.form.push(o.body.get('entry.1')), Promise.resolve({})) : Promise.reject(new Error('no signal'))) }; w.window = w; const c = vm.createContext(w); SRC.forEach((s) => s.runInContext(c));
    return { D: w.GD, S: w.GymSync, minute: async () => { every.forEach((f) => f()); await calm(); }, online: async () => { (ev.online || []).forEach((f) => f()); await calm(); } }; };
  p.lines = () => p.form.map((x) => P.parse(x, CODE, new Date(p.now).toISOString())).map((x) => { assert(x.is && x.line, 'the computer cannot read the line'); return x.line; }); return p;
}
const span = (doc, d) => { const b = T.blockOf(doc, d); return b ? b.start + ' to ' + b.end : 'none'; }, on = (w, d) => { const x = w.D.timesOn(d); return x ? x.start + ' to ' + x.end : 'none'; };

(async () => {
  await t('days he never changed send nothing; a change sends one line with the moment he pressed, and it goes once', async () => {
    const p = phone('2026-12-29T10:00:00'); let w = p.open(); await calm(); await w.minute(); assert.strictEqual(p.form.length, 0); assert.strictEqual(w.D.times(3, '18:00', 75), ''); await calm(); await w.minute(); await w.minute();
    assert.deepStrictEqual(C(p.lines()), [{ at: new Date('2026-12-29T10:00:00').toISOString(), days: { 1: ['16:00', '17:15', ''], 3: ['18:00', '19:15', ''], 4: ['16:00', '17:15', ''], 5: ['16:00', '17:15', ''] } }]);
    w = p.open(); await calm(); assert.strictEqual(p.form.length, 1, 'opened again it is not sent again'); w.D.numbers(1, 1, { sets: 4 }); await calm(); assert.strictEqual(p.lines()[1].days[1][2], 'Runs and legs', 'a day whose list he changed is his own'); w.D.numbers(1, 1, { sets: 5 }); await calm(); assert.strictEqual(p.form.length, 2, 'a change of numbers alone is not sent');
  });
  await t('without a signal each change keeps its own moment and goes later, in order; the same when the app was closed in between', async () => {
    const p = phone('2026-12-31T15:00:00'); let w = p.open(); await calm(); p.net = false; w.D.times(4, '18:00', 75); await calm(); p.at('2026-12-31T15:30:00'); w.D.addDay(2); await calm(); assert.strictEqual(p.form.length, 0); assert.strictEqual(w.S.line().kind, 'wait'); p.at('2027-01-01T16:00:00'); assert.strictEqual(w.S.late(), true);
    p.at('2026-12-31T16:20:00'); w = p.open(); await calm(); p.net = true; await w.online(); const l = p.lines(); assert.deepStrictEqual(l.map((x) => x.at), ['2026-12-31T15:00:00', '2026-12-31T15:30:00'].map((x) => new Date(x).toISOString())); assert.strictEqual(w.S.line().kind, 'ok');
    let doc = {}; l.forEach((x) => { doc = P.apply(doc, x, new Date(p.now)); }); assert.strictEqual(span(doc, '2026-12-31'), '18:00 to 19:15', 'pressed at 15:00, arrived at 16:20: today follows'); assert.strictEqual(span(doc, '2027-01-05'), '16:00 to 17:00');
  });
  await t('Undo and "Back to my programme" send the days as they then are, and the computer has the programme again', async () => {
    const p = phone('2026-12-28T09:00:00'), w = p.open(); await calm(); w.D.times(3, '18:00', 75); await calm(); p.now += 60000; w.D.undo(); await calm(); p.now += 60000; w.D.removeDay(5); await calm(); p.now += 60000; w.D.programme(); await calm(); let doc = {}; const l = p.lines(); assert.strictEqual(l.length, 4); l.forEach((x) => { doc = P.apply(doc, x, new Date(p.now)); });
    for (let i = 0; i < 28; i++) { const d = T.addDays('2026-12-28', i); assert.strictEqual(span(doc, d), span({}, d), d); }
  });
  await t('a gym day added on the computer stays after Undo on the phone, and goes after "Back to my programme", also when that press found the phone full', async () => {
    for (const full of [false, true]) { const p = phone('2026-12-28T09:00:00'), w = p.open(), at = () => new Date(p.now); await calm(); let doc = T.withChange({}, { days: [1, 2, 3, 4, 5] }, at(), at()), got = 0; const take = () => { p.lines().slice(got).forEach((x) => { doc = P.apply(doc, x, at()); got++; }); return span(doc, '2027-01-05'); };
      p.now += 60000; w.D.times(3, '18:00', 75); await calm(); assert.notStrictEqual(take(), 'none'); p.now += 60000; w.D.undo(); await calm(); assert.notStrictEqual(take(), 'none', 'Undo'); assert.strictEqual(got, 2);
      p.now += 60000; w.D.times(3, '18:00', 75); await calm(); take(); p.now += 60000; const raw = p.store['ttc-gym-sync-v1']; if (full) p.net = false; w.D.programme(); if (full) { p.store['ttc-gym-sync-v1'] = raw; p.net = true; } await calm(); await w.minute(); assert.strictEqual(take(), 'none', 'back to the programme'); assert.strictEqual(got, 4); }
  });
  await t('30/12 and 04/01: 16:30 to 17:45 on the phone too, in My days and for Food; his own start wins, his own length stays', async () => {
    const p = phone('2026-12-29T10:00:00'), w = p.open(); assert.deepStrictEqual(['2026-12-30', '2027-01-04', '2027-01-06', '2026-12-29'].map((d) => on(w, d)), ['16:30 to 17:45', '16:30 to 17:45', '16:00 to 17:15', 'none']); assert.deepStrictEqual(C([w.D.moved(3), w.D.moved(1), w.D.moved(4), w.D.moved(2)]), [['30/12 16:30 to 17:45'], ['04/01 16:30 to 17:45'], [], []]);
    w.D.times(3, '16:00', 90); assert.strictEqual(on(w, '2026-12-30'), '16:30 to 18:00'); w.D.times(3, '18:00', 75); assert.strictEqual(on(w, '2026-12-30'), '18:00 to 19:15'); assert.deepStrictEqual(C(w.D.moved(3)), []); p.at('2026-12-31T10:00:00'); w.D.programme(); assert.deepStrictEqual(C(w.D.moved(3)), [], 'gone by');
  });
  await t('days he changed in the version before go once, with the day of that press; an unreadable plan sends nothing', async () => {
    const p = phone('2026-12-26T10:00:00', false), w = p.open(); w.D.times(3, '18:00', 75); const k = JSON.parse(p.store['ttc-gym-sync-v1'] || '{}'); p.store['ttc-gym-sync-v1'] = J({ u: 'https://docs.google.com/forms/d/e/fake/formResponse', e: 'entry.1', c: CODE }); void k; p.at('2026-12-30T17:30:00'); const w2 = p.open(); await calm(); await w2.minute(); const l = p.lines(); assert.strictEqual(l.length, 1); assert.strictEqual(l[0].at, new Date('2026-12-26T10:00:00').toISOString());
    assert.strictEqual(span(P.apply({}, l[0], new Date(p.now)), '2026-12-30'), '18:00 to 19:15'); const q = phone('2026-12-30T10:00:00'); q.store['gym-plan-mine-v1'] = '{"v":1,'; q.open(); await calm(); assert.strictEqual(q.form.length, 0);
  });
  await t('a second window that is behind never sends the old days again', async () => {
    const p = phone('2026-12-29T10:00:00'), a = p.open(), b = p.open(); await calm(); a.D.load(); b.D.win.take(); b.D.times(3, '18:00', 75); await calm(); p.now += 60000; await a.minute(); await a.online(); await b.minute(); assert.strictEqual(p.lines().length, 1); assert.strictEqual(p.lines()[0].days[3][0], '18:00');
  });
  await t('a full phone: what left is not sent again each minute, and the change goes when there is room', async () => {
    const p = phone('2026-12-29T10:00:00'), w = p.open(); await calm(); p.net = false; w.D.times(3, '18:00', 75); await calm(); p.limit = 1; p.net = true; await w.minute(); await w.minute(); await w.minute(); assert.strictEqual(p.form.length, 1); p.limit = 0; await w.minute(); await w.minute(); assert.strictEqual(p.form.length, 1);
    p.now += 60000; const raw = p.store['ttc-gym-sync-v1']; w.D.times(3, '19:00', 75); p.store['ttc-gym-sync-v1'] = raw; await calm(); await w.minute(); assert.strictEqual(p.lines()[p.form.length - 1].days[3][0], '19:00');
  });
  await t('random changes, with and without a signal, the app closed and opened: for every day ahead phone and computer give the same time, and no day gone by changes', async () => {
    const RUNS = +arg('runs', 300); let days = 0;
    for (let run = 1; run <= RUNS; run++) { let s0 = (run * 2654435761) >>> 0; const R = (k) => { s0 = (s0 + 0x6D2B79F5) | 0; let q = Math.imul(s0 ^ (s0 >>> 15), 1 | s0); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return Math.floor(((q ^ (q >>> 14)) >>> 0) / 4294967296 * k); };
      const p = phone('2026-12-25T08:00:00'); let w = p.open(), doc = {}, got = 0; const held = {}, log = []; const today = () => T.addDays(new Date(p.now).toISOString().slice(0, 10), 0);
      for (let k = 0; k < 30; k++) { p.now += (10 + R(800)) * 60000; const d = R(7), a = R(9), D = w.D; p.net = R(3) > 0; let no = '';
        if (a < 3 && D.day(d)) no = D.times(d, ('0' + (6 + R(17))).slice(-2) + ':' + ('0' + R(4) * 15).slice(-2), 30 + R(8) * 15); else if (a === 3) no = D.addDay(d); else if (a === 4 && D.day(d)) no = D.removeDay(d); else if (a === 5 && D.day(d)) no = D.moveDay(d, R(7)); else if (a === 6) no = D.undo(); else if (a === 7 && D.day(d)) no = R(2) ? D.rename(d, 'Mine ' + d) : D.programme(); else if (a === 8) w = p.open(); log.push(new Date(p.now).toString().slice(4, 21) + ' ' + a + ' ' + d + ' ' + (no || '') + (p.net ? '' : ' no signal'));
        await calm(); if (p.net) await w.minute(); const l = p.lines().slice(got); got += l.length; l.forEach((x) => { doc = P.apply(doc, x, new Date(p.now)); }); const now = today(), why = '\n run ' + run + ' ' + log.slice(-5).join('\n   ');
        Object.keys(held).forEach((x) => { if (x < now) assert.strictEqual(span(doc, x), held[x], x + ' has gone by' + why); }); for (let i = 0; i < 28; i++) { const x = T.addDays(now, i); held[x] = span(doc, x); if (i && p.net) { assert.strictEqual(span(doc, x), on(w, x), x + why); days++; } } }
    } console.log('     ' + RUNS + ' runs, ' + days + ' days compared');
  });
  // ---- the weeks after 13, with the phone's own numbers
  await t('week 14 has the plan of week 10, 17 of 13, 18 of 10, on phone and computer; the number goes on; weights start from what he lifted, and a test weight is one step above the last test he did, never higher for a test he missed', async () => {
    const g = {}; g.window = g; const c = vm.createContext(g); SRC.slice(0, 2).forEach((s) => s.runInContext(c)); const F = g.Fill, GT = g.Training, GP = g.GYM_PLAN, mon = (k) => T.addDays('2026-12-21', 7 * (k - 1)), look = (b) => C([b.type, b.left, b.cardio.map((x) => [x.kind, x.min, x.efforts]), b.items.map((x) => [x.key, x.sets.length, x.range, x.left])]), of = (h, k, o) => F.build(GT, GP, h, T.addDays(mon(k), o || 0), { week: GT.weekOf(null, T.addDays(mon(k), o || 0)) });
    [[14, 10], [15, 11], [16, 12], [17, 13], [18, 10], [21, 13], [40, 12]].forEach(([a, b]) => { [0, 2, 3, 4].forEach((o) => { assert.deepStrictEqual(look(of([], a, o)), look(of([], b, o)), a + ' as ' + b); assert.strictEqual(of([], a, o).week, a); }); }); assert.strictEqual(GT.weekOf(null, mon(14)), 14); assert.strictEqual(mon(14), '2027-03-22');
    const test = (k, kg) => ({ date: mon(k), kept: 'full', week: k, exercises: [{ key: 'squat', name: 'Squat', sets: [{ kg, reps: 5, left: 2, test: true }, { kg: kg * 0.8, reps: 8, left: 3 }, { kg: kg * 0.8, reps: 8, left: 3 }] }] }), sq = (b) => C(b.items.filter((x) => x.key === 'squat')[0].sets.map((z) => +z.kg || 0)); const h = [test(13, 100)];
    assert.strictEqual(sq(of(h, 17))[0], 105); assert.strictEqual(sq(of(h, 21))[0], 105, 'the test of week 17 was missed'); assert.strictEqual(sq(of(h.concat(test(17, 105)), 21))[0], 110); assert(sq(of(h, 14)).every((k) => k <= 85), 'week 14 goes on from the 80 kg he lifted: ' + sq(of(h, 14)));
  });
  console.log(n + ' passed'); if (fails.length) { console.log('\nFAILED ' + fails.length + '\n- ' + fails.join('\n- ')); process.exit(1); }
})();
