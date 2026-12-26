/* The rest between sets and its alarm (24/12/2026): how long, why, the bar, the sound, the screen that stays on, and the page "Rest and alarm". ui.js hands over its bar and sheets in start().
   HOW LONG. His own time for an exercise wins (My days, or "Keep" in the bar). An exercise from the list has its own. Else the table: each lift of the programme has one mark, in MARK, set once by hand; nothing is read from a name.
   WHERE FROM. His programme (17/12/2026): about 2 minutes on the big lifts, 1 to 1.5 on the rest. ACSM position stand 2009 (Med Sci Sports Exerc 41:687): 3 to 5 minutes for 1 to 6 reps with heavy weights, at least 2 to 3 for the main lifts, 1 to 2 for the others.
   SOUND ON AN IPHONE, read in WebKit's own code on 24/12/2026. A sound made here mixes with his music and is silent when the phone is on silent (AudioSessionIOS.mm: Ambient). navigator.audioSession.type 'playback' rings on silent and stops his music,
   and the music is not told that it may go on (AudioSessionCocoa.mm: setActive:NO withOptions:0). So it is set only while the alarm rings, only when he chose it, and the page says he may have to start his music again.
   With the phone locked or another app in front the sound is stopped (AudioContext.cpp, EnteringBackground), unless the page holds 'playback' for the whole rest, which would stop his music for the whole rest: left out, and Settings says it cannot ring then.
   'gym-rest-v1' holds what he changed here. Missing = nothing changed. Unreadable = the table is used, and the text is put aside before anything is written. */
(function () {
  'use strict';
  var D = window.GD, KEY = 'gym-rest-v1', STEP = 15, LEAST = 15, MOST = 600, ROUNDS = 3, GAP = 3, LATE = 60;
  var TABLE = [['heavy', 'Test set, or 5 reps or fewer', 180], ['big', 'Big lift', 120], ['other', 'Other lift', 90], ['small', 'Small and core', 60], ['warm', 'Warm-up set', 60], ['run', 'Sprint runs', 120]], WHY = { heavy: '5 reps or fewer', big: 'big lift', other: 'other lift', small: 'small and core', warm: 'warm-up', run: 'sprint run' };
  var MARK = { squat: 'big', bench: 'big', benchblock: 'big', pullup: 'big', hipthrust: 'big', rdl: 'big', incline: 'other', pulldown: 'other', pulldownblock: 'other', split: 'other', goblet: 'other', deadbug: 'small', sideplank: 'small', carry: 'small', bridge: 'small',
    birddog: 'small', 'sw-squat': 'other', 'sw-rdl': 'other', 'sw-hipthrust': 'small', 'sw-bridge': 'small', 'sw-carry': 'small' }, LIGHTER = { heavy: 'big', big: 'other', other: 'small' };
  var SOUNDS = [['beeps', 'Beeps'], ['bell', 'Bell'], ['rising', 'Rising']];
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

  // ---- what he chose
  function empty() { return { v: 1, times: {}, was: null, on: true, sound: 'beeps', loud: false, soft: false, heard: '' }; }
  function read() {
    var t; try { t = localStorage.getItem(KEY); } catch (e) { return { ok: true, v: empty() }; } if (t === null || t === '') return { ok: true, v: empty() };
    try { var v = JSON.parse(t); if (!v || v.v !== 1 || !v.times || typeof v.times !== 'object') return { ok: false, raw: t, v: empty() }; return { ok: true, v: Object.assign(empty(), v) }; } catch (e) { return { ok: false, raw: t, v: empty() }; }
  }
  var S = read().v; function load() { S = read().v; }
  function change(fn) { if (!D.win.mine()) return D.win.OTHER; var r = read(); try { if (!r.ok) localStorage.setItem(KEY + '-unreadable', r.raw); fn(r.v); D.put(KEY, JSON.stringify(r.v)); } catch (e) { return 'This phone could not keep it: its storage is full or blocked.'; } S = r.v; return ''; }

  // ---- how long, and why
  function table(k) { var v = +S.times[k]; if (v >= LEAST && v <= MOST) return v; return TABLE.filter(function (t) { return t[0] === k; })[0][2]; }
  function mark(x) { return MARK[x.key] || 'other'; }
  function level(k, type) { var n = type === 'lighter' && LIGHTER[k]; return n ? { sec: Math.min(table(k), table(n)), why: 'lighter week' } : { sec: table(k), why: WHY[k] }; }
  // called once for each step when a day is made (engine.js): the time the exercise has as a rule, for My days
  function put(x, type) { if (x.kind !== 'lift' || x.restBy === 'mine') return x; if (x.own) { x.restBy = 'own'; return x; } x.restBy = 'table'; x.rest = level(x.testOnly ? 'heavy' : mark(x), type).sec; return x; }
  // RULE, his own time for an exercise. Two places know it, and only his() reads them, so every form of an exercise asks the same: the whole one, the one of the 20 minutes ('squat:20'), the one that comes back after a gentler one.
  // 1. Its line in his day as it is now: a time he set counts at once, and one he took back is gone.
  // 2. No line any more, because he moved the day or took the exercise out in the middle of the session: his last time for it on that date. st.rests = { date: { exercise: seconds } }, written by note() just before each change of his days, so it is what stood there last.
  // The gentler exercise of today and the pull-up test are other exercises: his time is not for them.
  function other(x) { return x.testOnly || /^sw-/.test(x.id); }
  function keyOf(x) { return x.own ? x.id : x.key; }   // the same exercise twice in a day: 'x-push-up' and 'x-push-up:2'
  function named(l) { var n = {}; return l.map(function (it) { var k = it.p || 'x-' + it.x; n[k] = (n[k] || 0) + 1; return n[k] > 1 ? k + ':' + n[k] : k; }); }
  function lines(dow) { return named(D.items(dow)); }
  function slot(ss, x) { return other(x) ? -1 : lines(ss.dow).indexOf(keyOf(x)); }   // -1: it has no line
  function his(ss, x) { if (other(x)) return null; var i = slot(ss, x), t = i < 0 ? (((window.GE || {}).st || {}).rests || {})[ss.date] : D.items(ss.dow)[i], v = !t ? null : i < 0 ? t[keyOf(x)] : t.rest; return v == null ? null : v; }
  function note(st, today) {
    var all = st.rests = st.rests || {}, ds = Object.keys(st.days); if (ds.indexOf(today) < 0) ds.push(today);
    ds.forEach(function (d) { var dow = new Date(d + 'T12:00:00').getDay(), l = lines(dow), t = all[d] || {}; l.forEach(function (k, i) { var v = D.items(dow)[i].rest; if (v == null) delete t[k]; else t[k] = v; }); if (Object.keys(t).length) all[d] = t; else delete all[d]; });
    while ((ds = Object.keys(all).sort()).length > 14) delete all[ds[0]];
  }
  // Versions 24 and 24.1 read the time from the exercise itself (x.rest). It is written there for them, should one of them be put back in the middle of a session; his() never reads it
  function forOld(ss) { ss.steps.concat(ss.away || []).forEach(function (x) { [x, x.orig].forEach(function (y) { if (!y || y.kind !== 'lift' || other(y)) return; var v = his(ss, y); if (v != null) { y.rest = v; if (!y.own) y.restBy = 'mine'; } else if (y.restBy === 'mine') { y.restBy = ''; put(y, ss.type); } }); }); }
  // When the page opens. An older version (24, 24.1) may have been on the phone since: it knows no record, or carried an old one along. So what a line said last is read again from the list of his changes, which every version keeps.
  // Only when that list says nothing about an exercise does the record stay, or, for a session of 24.1 without a record, the time in the exercise itself
  function bring(st, today) {
    var all = st.rests, ds = Object.keys(st.days); if (ds.indexOf(today) < 0) ds.push(today); if (!all) all = st.rests = {};
    ds.forEach(function (d) { var ss = st.days[d], dow = new Date(d + 'T12:00:00').getDay(), t = all[d], has = lines(dow), seen = {}; if (!t) { t = {}; if (ss) (ss.away || []).concat(ss.steps || []).forEach(function (x) { [x, x.orig].forEach(function (y) { if (y && y.kind === 'lift' && !other(y) && (y.restBy === 'mine' || y.own)) t[keyOf(y)] = y.rest; }); }); }
      D.stood(dow, d).forEach(function (l) { named(l).forEach(function (k, i) { if (seen[k] || has.indexOf(k) >= 0) return; seen[k] = 1; if (l[i].rest == null) delete t[k]; else t[k] = l[i].rest; }); }); if (Object.keys(t).length) all[d] = t; else delete all[d]; });
  }
  // after set j of this exercise: { sec, why }
  function after(ss, x, j) {
    var z = x.sets[j] || {}; if (x.kind === 'run') return x.rest > 0 ? { sec: S.times.run ? table('run') : x.rest, why: WHY.run } : { sec: 0, why: '' }; if (x.kind !== 'lift') return { sec: x.rest || 0, why: 'this exercise' };
    var t = his(ss, x); if (x.own) return { sec: t == null ? x.rest : t, why: 'this exercise' }; if (t != null) return { sec: t, why: 'your own time' };
    if (z.warm) return level('warm', ss.type); if (x.testOnly || z.test) return { sec: level('heavy', ss.type).sec, why: 'test set' };
    return level(mark(x) !== 'small' && x.unit === 'reps' && z.v > 0 && z.v <= 5 ? 'heavy' : mark(x), ss.type);
  }

  // is the rest after set j the exercise's own rule? Not after a warm-up or a test set, and not in a lighter week: such a rest is an exception, and Keep would make it the rest after every set
  function plain(ss, x, j) { if (x.kind !== 'lift') return false; if (x.own || his(ss, x) != null) return true; var z = x.sets[j] || {}; return !z.warm && !z.test && !x.testOnly && ss.type !== 'lighter'; }

  // ---- the sound. tones() only writes three tones on a sound context, so a test can read what it really plays
  function tones(c, out, kind, at) {
    var L = kind === 'bell' ? [[880, 0, 0.55], [880, 0.6, 0.55], [880, 1.2, 0.8]] : kind === 'rising' ? [[784, 0, 0.24], [988, 0.34, 0.24], [1319, 0.68, 0.45]] : [[1175, 0, 0.2], [1175, 0.32, 0.2], [1175, 0.64, 0.34]], made = [];
    L.forEach(function (t) { (kind === 'bell' ? [[1, 0.6], [2.76, 0.25], [5.4, 0.12]] : [[1, 0.6], [2, 0.25], [3, 0.12]]).forEach(function (p) {
      var o = c.createOscillator(), g = c.createGain(), s = at + t[1], e = s + t[2]; o.frequency.value = t[0] * p[0]; g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(p[1], s + 0.012); if (kind !== 'bell') g.gain.setValueAtTime(p[1], e - 0.04); g.gain.exponentialRampToValueAtTime(0.0001, e); o.connect(g); g.connect(out); o.start(s); o.stop(e + 0.02); made.push(o); }); });
    return made;
  }
  var ctx = null, out = null, nodes = [], done = null, busy = false;
  // old: a lock, a call or another app came between, or it stood still for two seconds; it may say "running" and give nothing, so his next touch makes a new one. mute: since when it has not been running while a rest runs. clock: where its own time stood at the last look
  var old = false, mute = 0, clock = -1, QUIET = 2000;
  function runs() { if (!ctx) return false; if (ctx.state === 'interrupted') old = true; var c = ctx.currentTime, on = ctx.state === 'running' && c !== clock; clock = c; return on; }
  function session(t) { try { if (navigator.audioSession && navigator.audioSession.type !== t) navigator.audioSession.type = t; } catch (e) {} }
  function can() { return !!(window.AudioContext || window.webkitAudioContext); }
  // starts the sound under his finger, still silent and beside his music, so that the alarm needs no press later. Gives whether it runs. finger: called under his touch, the only moment at which a new sound may start
  function wake(finger) {
    if (!can()) return Promise.resolve(false);
    try { if (ctx && finger && (old || ctx.state === 'interrupted')) { var gone = ctx; ctx = null; try { gone.close().catch(function () {}); } catch (e) {} } if (!ctx) old = false;
      if (!ctx || ctx.state === 'closed') ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'running') return Promise.resolve(true); var c = ctx; return Promise.race([c.resume().then(function () { return c.state === 'running'; }, function () { return false; }), new Promise(function (r) { setTimeout(function () { r(c.state === 'running'); }, 1500); })]); } catch (e) { return Promise.resolve(false); }
  }
  function play(rounds, soft) {
    cut(); if (!ctx || ctx.state !== 'running') return false; if (S.loud && !soft) session('playback'); out = ctx.createGain(); out.gain.value = soft ? 0.18 : 0.9; out.connect(ctx.destination); var at = ctx.currentTime + (S.loud && !soft ? 0.15 : 0.03), i;
    if (soft) { var o = ctx.createOscillator(); o.frequency.value = 660; o.connect(out); o.start(at); o.stop(at + 0.16); nodes = [o]; } else for (i = 0; i < rounds; i++) nodes = nodes.concat(tones(ctx, out, S.sound, at + i * GAP));
    busy = true; done = setTimeout(cut, (soft ? 0.5 : (rounds - 1) * GAP + 2.4) * 1000); return true;
  }
  var shook = false;
  function shake(rounds) { try { if (navigator.vibrate) { shook = true; var p = [], i; for (i = 0; i < rounds; i++) p = p.concat([200, 120, 200, 120, 340, GAP * 1000 - 980]); navigator.vibrate(p); } } catch (e) {} }
  function hush() { cut(); if (shook) { shook = false; try { navigator.vibrate(0); } catch (e) {} } }   // the sound and the shaking
  function cut() { clearTimeout(done); if (!busy && !nodes.length) return; nodes.forEach(function (o) { try { o.stop(); } catch (e) {} }); nodes = []; if (out) { try { out.disconnect(); } catch (e) {} out = null; } busy = false; session('auto'); }
  function sleep() { if (ctx && ctx.state === 'running' && !busy) { try { ctx.suspend().catch(function () {}); } catch (e) {} } }
  function hear() { busy = true; wake(true).then(function (ok) { if (!ok) { busy = false; return; } play(1); }); }

  // ---- the screen stays on while a rest runs and while the alarm rings, and not after
  var lock = null, want = false, asking = false, refused = false;
  function awake(on) {
    want = on; if (lock && lock.released) lock = null; if (!on) { if (lock) { var l = lock; lock = null; l.release().catch(function () {}); } return; } if (lock || asking || refused || document.hidden || !navigator.wakeLock) return;
    asking = true; navigator.wakeLock.request('screen').then(function (l) { asking = false; if (!want) { l.release().catch(function () {}); return; } lock = l; l.addEventListener('release', function () { if (lock === l) lock = null; }); }, function () { asking = false; refused = true; });
  }

  // ---- the rest that runs: { end, total, rung, sec, why, name, item, id, date, plain, changed, pre }. It is saved with the open day, so it goes on after the app was closed
  var A = null, trial = '', shown = '';
  function begin(ss, x, j) {
    var a = after(ss, x, j), now = Date.now(), r = A.get(); hush(); trial = ''; if (!(a.sec > 0)) { if (r && r.end <= now) A.set(null); return; }
    A.set({ end: now + a.sec * 1000, total: a.sec, rung: 0, sec: a.sec, why: a.why, name: x.name, item: x.item == null ? null : x.item, id: x.id, date: ss.date, plain: plain(ss, x, j) }); refused = false; mute = 0; if (S.on) wake(true);
  }
  // can this time be kept for the exercise? Only where the rest is the exercise's own (plain), and only for an exercise that stands in his day as it is now, not for the gentler one of today
  function place(r) { var ss = r.item == null || !r.plain ? null : A.ses(), x = ss && ss.date === r.date && ss.steps.filter(function (q) { return q.item === r.item && q.id === r.id; })[0]; if (!x || x.kind !== 'lift' || r.sec > 900 || ss.plan !== JSON.stringify(D.day(ss.dow))) return null; var i = slot(ss, x); return i < 0 ? null : { dow: ss.dow, i: i }; }
  function ring(r) {
    if (!S.on) return; shake(ROUNDS); if (ctx && ctx.state === 'running') { play(ROUNDS); return; } var end = r.end; busy = true;
    wake().then(function (ok) { var q = A.get(); if (busy && !nodes.length) busy = false; if (ok && q && q.end === end && !touched(q) && !document.hidden && Date.now() - end <= LATE * 1000) play(ROUNDS); });
  }
  var touch = 0, lift = 0; function touched(r) { return touch >= r.rung; }
  function tick() {
    if (!A || document.hidden) return; var r = A.get(); if (!D.win.mine()) { hush(); awake(false); sleep(); return; }
    if (r && Date.now() - r.end > 3600e3) { A.set(null); A.kept(); r = null; }
    if (!r) { mute = 0; awake(false); sleep(); show(null); return; }
    var left = (r.end - Date.now()) / 1000; listen(left > 0);
    if (left <= 0 && !r.rung) { r.rung = Date.now(); A.say('Rest is over'); if (-left <= LATE) ring(r); A.kept(); }
    if (S.on && S.soft && left <= 10 && left > 8 && !r.pre && r.sec > 20) { r.pre = 1; if (ctx && ctx.state === 'running') play(1, true); } else if (left > 10) r.pre = 0;
    awake(left > 0 || busy); if (left <= 0 && !busy) sleep(); show(r, left);
  }
  // does the sound run while the rest runs? The line in the bar goes a moment after his touch, not between his touch and its click, so that nothing moves under his finger
  function listen(on) { if (!on || !S.on || !can()) { mute = 0; return; } if (!runs()) { mute = mute || Date.now(); if (Date.now() - mute >= QUIET && ctx) old = true; } else if (Date.now() - Math.max(touch, lift) > 400) mute = 0; }
  function show(r, left) {
    var el = A.el, on = !!r && A.screen() === 'session'; document.body.classList.toggle('resting', on); if (!on) { el.hidden = true; shown = ''; return; }
    if (el.hidden || !el.querySelector('.rb')) { el.innerHTML = '<div class="rx" hidden></div><div class="rb"><i></i><span><b></b><small></small></span><button data-rest="-15" aria-label="15 seconds less">−15</button><button data-rest="15" aria-label="15 seconds more">+15</button><button data-rest="skip">Skip</button></div>'; el.hidden = false; shown = ''; }
    var over = left <= 0, rx = el.querySelector('.rx'), h = extra(r); el.classList.toggle('over', over); el.querySelector('[data-rest="-15"]').hidden = over;
    el.querySelector('.rb b').textContent = over ? 'Go +' + mmss(Math.floor(-left)) : mmss(Math.ceil(left)); el.querySelector('.rb small').textContent = over ? 'since the rest ended' : r.sec ? mmss(r.sec) + ', ' + r.why : ''; el.querySelector('i').style.transform = 'scaleX(' + Math.max(0, Math.min(1, left / r.total)) + ')';
    if (h !== shown) { shown = h; rx.innerHTML = h; rx.hidden = !h; if (/^<p>Touch/.test(h) && Date.now() - touch > QUIET) A.reveal(); }   // this line comes by itself: the next set stays in view
  }
  // at most one more line in the bar: that it cannot ring yet, keep the changed time, or hear the alarm once
  function extra(r) {
    if (mute && Date.now() - mute >= QUIET && !trial) return '<p>Touch once, then it can ring</p>';
    if (r.changed && place(r)) return '<button data-r="keep">Keep ' + mmss(r.sec) + ' for this exercise</button>';
    if (!S.on || S.heard || !can()) return ''; if (!trial) return '<button data-r="hear">Alarm between sets: press to hear it</button>';
    return (trial === 'loud' ? '<p>It now rings on silent. Music from other apps stops.</p>' : '') + '<button data-r="heard">Heard it</button><button data-r="nosound">No sound</button>';
  }
  function shift(by) {
    var r = A.get(), now = Date.now(); if (!r) return; var len = r.sec || r.total, left = (r.end - now) / 1000;
    if (left > 0) { r.end += by * 1000; r.sec = Math.max(LEAST, len + by); if (r.end <= now) { r.end = now; r.rung = now; } }   // he ended it himself: no alarm
    else if (by > 0) { r.sec = Math.ceil((len - left + by - 0.5) / STEP) * STEP; r.end = now + by * 1000; r.rung = 0; } else return;
    r.total = Math.max(r.total, (r.end - now) / 1000); r.changed = true; r.why = 'your change'; if (S.on && r.end > now) wake(true);
  }
  function keep() {
    var r = A.get(), p = r && place(r); if (!p) return A.toast('This exercise is not in the day any more.'); var no = D.numbers(p.dow, p.i, { rest: r.sec }); if (no) return A.toast(no);
    r.changed = false; r.why = 'your own time'; A.render(); A.toast(mmss(r.sec) + ' from now on for ' + r.name + '. Undo is in My days.');
  }

  // ---- the page "Rest and alarm"
  function row(k, name, small, on) { return '<button data-r="' + k + '" aria-pressed="' + on + '"><span>' + name + (small ? '<small>' + small + '</small>' : '') + '</span><b>' + (on ? 'On' : 'Off') + '</b></button>'; }
  function page() {
    var own = Object.keys(S.times).length;
    return '<main class="sub-page rests"><header class="hh"><button class="ic" data-go="settings" aria-label="Back">' + window.GV.I.back + '</button><h1>Rest and alarm</h1></header><h2>Alarm</h2>' + (can() ? '' : '<p class="none">This browser cannot play the alarm.</p>') + '<div class="menu">' + row('on', 'Alarm when a rest ends', '', S.on) + '</div><h3>Sound: press one to hear it</h3><div class="seg three" role="group">' + SOUNDS.map(function (s) { return '<button data-r="sound:' + s[0] + '" aria-pressed="' + (S.sound === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div><div class="menu">' +
      row('loud', 'Ring when the phone is on silent', 'Music from other apps stops. You may have to start it again.', S.loud) + row('soft', 'Soft beep 10 seconds before', 'Not heard when the phone is on silent.', S.soft) + '</div>' + (S.on ? '<p class="wk">It rings while the gym page is open. The screen stays on during a rest.</p><p class="wk">It cannot ring when you lock the phone, open another app or go to Food.</p>' : '<p class="wk">The alarm is off. The bar still counts, and the screen stays on during a rest.</p>') + '<p class="wk">When you come back, the bar shows how long ago the rest ended.</p>' +
      '<h2>Rest after a set</h2><ul class="rt">' + TABLE.map(function (t) { var v = table(t[0]); return '<li><span>' + t[1] + '</span><button data-rest="' + t[0] + ':-15" aria-label="' + t[1] + ', 15 seconds less"' + (v <= LEAST ? ' disabled' : '') + '>−15</button><b>' + mmss(v) + '</b><button data-rest="' + t[0] + ':15" aria-label="' + t[1] + ', 15 seconds more"' + (v >= MOST ? ' disabled' : '') + '>+15</button></li>'; }).join('') + '</ul><p class="wk">In a lighter week: big lift ' + mmss(level('big', 'lighter').sec) + ', other lift ' + mmss(level('other', 'lighter').sec) + '.</p><p class="wk">A time you set for one exercise stays as you set it. Change it in My days.</p>' +
      (own ? '<button class="line flush" data-r="back">Back to my programme’s times</button>' : S.was ? '<button class="line flush" data-r="mine">Bring my times back</button>' : '') + '</main>';
  }

  // ---- every press: the bar and the page
  function press(v) {
    var p = v.split(':'), a = p[0], no = '', times = S.times; if (/^-?15$/.test(a)) { shift(+a); A.kept(); tick(); return A.reveal(); }
    if (a === 'skip') { hush(); A.set(null); A.kept(); return tick(); } if (a === 'keep') return keep();
    if (a === 'hear') { trial = 'asked'; hear(); tick(); return A.reveal(); }
    if (a === 'heard') { hush(); no = change(function (s) { s.heard = 'yes'; }); trial = ''; tick(); return A.toast(no || 'Good. It rings when a rest ends.'); }
    if (a === 'nosound') { if (trial === 'loud') { hush(); no = change(function (s) { s.heard = 'no'; }); trial = ''; tick(); return A.toast(no || 'Turn the volume up, then try it in Settings, Rest and alarm.'); } no = change(function (s) { s.loud = true; }); if (no) return A.toast(no); trial = 'loud'; hear(); tick(); return A.reveal(); }
    if (a === 'sound') { no = change(function (s) { s.sound = p[1]; }); if (!no) hear(); }
    else if (a === 'on' || a === 'loud' || a === 'soft') { hush(); no = change(function (s) { s[a] = !s[a]; }); }
    else if (a === 'back') no = change(function (s) { s.was = s.times; s.times = {}; }); else if (a === 'mine') no = change(function (s) { s.times = s.was || {}; s.was = null; });
    else if (p.length === 2) { var t = Math.max(LEAST, Math.min(MOST, table(a) + +p[1])); no = change(function (s) { s.times[a] = t; if (t === TABLE.filter(function (q) { return q[0] === a; })[0][2]) delete s.times[a]; s.was = null; }); }
    if (!no && S.times !== times && (p.length === 2 && a !== 'sound' || a === 'back' || a === 'mine')) A.fresh();   // only the rests of the open days, nothing he typed there
    A.render(); if (no) A.toast(no);
  }
  function start(api) {
    A = api; window.GX.pages.alarm = page;
    // the first touch anywhere ends the alarm; each touch while a rest runs wakes the sound, and makes a new one after a lock, a call or another app
    window.addEventListener('pointerdown', function () { touch = Date.now(); hush(); }, true);
    ['touchend', 'click', 'keydown'].forEach(function (n) { window.addEventListener(n, function (e) { if (n === 'keydown') { touch = Date.now(); hush(); } else lift = Date.now(); refused = false; var r = A.get(); if (r && S.on && r.end > Date.now()) wake(true); }, true); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { hush(); old = !!ctx; mute = 0; return; } refused = false; mute = 0; load(); var r = A.get(); if (r && S.on && r.end > Date.now()) wake(); tick(); });
  }
  window.GR = { v: 25, MARK: MARK, TABLE: TABLE, put: put, note: note, bring: bring, forOld: forOld, after: after, table: table, tones: tones, set: function () { return S; }, load: load, change: change, begin: begin, tick: tick, press: press, page: page, sound: function () { return ctx; }, off: function () { hush(); awake(false); sleep(); }, start: start, word: function () { return S.on ? 'On' : 'Off'; } };
})();
