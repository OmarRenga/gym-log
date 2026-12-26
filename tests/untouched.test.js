// An untouched phone: 20 weeks of the programme as it stands, done as shown with random reps and random "could do more". Every weight, rep, minute and run filled in
// is the one version 18 (the real files, from git) fills in from the same saved sessions. After week 13 version 18 is told that weeks 10 to 13 come again, today and in the saved sessions; it stayed in week 13 by itself. Made-up people only.
// Run: node tests/untouched.test.js [people, 12]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process'), J = JSON.stringify, ROOT = path.join(__dirname, '..'), V18 = 'b4b43d4', N = +process.argv[2] || 12;
const git = (f) => cp.execFileSync('git', ['show', V18 + ':' + f], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const NEW = ['gym-plan.js', 'gym-fill.js', 'exercises.js', 'days.js', 'rest.js', 'engine.js'].map((f) => new vm.Script(read(f), { filename: f })), OLD = ['gym-plan.js', 'gym-fill.js'].map((f) => new vm.Script(git(f), { filename: 'v18-' + f }));
const KEY = 'ttc-gym-session-v1', FIRST = { squat: 60, bench: 50, rdl: 60, hipthrust: 60, incline: 20, pulldown: 40 }; const again = (w) => (w > 13 ? 10 + (w - 14) % 4 : w); let days = 0, sets = 0; const off = [];
for (let seed = 1; seed <= N; seed++) {
  let s = seed * 7919; const rnd = (k) => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor(s / 2147483648 * k); };
  const p = { now: Date.parse('2026-12-28T10:00:00'), store: { [KEY]: J({ handle: 5, dbMax: 50, cableStep: 2.5, dbStep: 5, equipSet1812: 1, sent: {}, sessions: {} }) } }, D = Date, F = function (...a) { return a.length ? new D(...a) : new D(p.now); }; F.prototype = D.prototype; F.now = () => p.now; F.parse = D.parse; F.UTC = D.UTC;
  const world = (src) => { const w = { localStorage: { getItem: (k) => (k in p.store ? p.store[k] : null), setItem: (k, v) => { p.store[k] = String(v); }, removeItem: (k) => { delete p.store[k]; } }, Date: F, console, atob: (x) => Buffer.from(x, 'base64').toString('binary') }; w.window = w; const c = vm.createContext(w); src.forEach((x) => x.runInContext(c)); return w; }, a = world(NEW), b = world(OLD), G = a.GE;
  for (let k = 0; k < 140; k++) {
    const x = new Date(Date.UTC(2026, 11, 28 + k)); if (![1, 3, 4, 5].includes(x.getUTCDay())) continue; const d = x.toISOString().slice(0, 10); p.now = Date.parse(d + 'T16:00:00'); G.st.date = d; const ss = G.get(d), v = JSON.parse(p.store[KEY]);
    const f = b.Fill.build(b.Training, b.GYM_PLAN, Object.keys(v.sessions).sort().map((q) => Object.assign({}, v.sessions[q], { week: again(v.sessions[q].week) })), d, { week: again(a.Training.weekOf(null, d)), pull: v.pull, dbStep: v.dbStep, handle: v.handle, dbMax: v.dbMax, cableStep: v.cableStep });
    const was = f.items.filter((i) => !i.testOnly).map((i) => i.key + ' ' + i.sets.map((z) => z.kg + 'x' + (i.unit === 'seconds' ? z.sec : z.reps)).join(' ')).sort().concat(f.cardio.map((c) => 'ride ' + c.min), f.run ? ['runs ' + f.run.runs + ' ' + f.run.dist + ' ' + f.run.effort] : []);
    const now = ss.steps.filter((i) => i.kind === 'lift' && !i.testOnly).map((i) => i.key + ' ' + i.sets.map((z) => z.kg + 'x' + z.v).join(' ')).sort().concat(ss.steps.filter((i) => i.kind === 'ride').map((i) => 'ride ' + i.sets[0].min), ss.steps.filter((i) => i.kind === 'run').map((i) => 'runs ' + i.sets.length + ' ' + i.dist + ' ' + i.effort));
    days++; sets += now.join(' ').split('x').length; if (J(was) !== J(now)) off.push('person ' + seed + ', ' + d + '\n   version 18 ' + J(was.filter((q) => !now.includes(q))) + '\n   now        ' + J(now.filter((q) => !was.includes(q))));
    ss.steps.forEach((i) => { i.sets.forEach((z, j) => { if (i.kind === 'lift') { if (G.lacks(i, z) === 'kg') G.setNum(i, j, 'kg', FIRST[i.key] || 20); if (G.lacks(i, z)) G.setNum(i, j, 'v', 8); if (!z.test) z.v = Math.max(1, +z.v + rnd(4) - 1); } z.done = true; G.stamp(ss); p.now += 60000; }); if (i.leftNow != null) i.leftNow = rnd(6); }); ss.pain = 1; ss.tight = 'no'; G.finish(ss); const e = G.keep(); if (e) throw new Error(e);
  }
}
console.log(off.length ? 'FAILED: ' + off.length + ' of ' + days + ' days differ\n' + off.slice(0, 6).join('\n') : days + ' days (' + sets + ' numbers) of ' + N + ' people are the same as in version 18'); process.exit(off.length ? 1 : 0);
