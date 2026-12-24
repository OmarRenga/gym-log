/* Every press, the number pad, the rest countdown, the sheets, history, settings and the end of a session (24/12/2026). What is saved, and how, is in engine.js. */
(function () {
  'use strict';
  var G = window.GE, V = window.GV, D = window.GD, X = window.GX, st = G.st, esc = V.esc, I = V.I, f = G.fnum, stage = document.getElementById('stage'), sheet = document.getElementById('sheet'), restEl = document.getElementById('rest'), live = document.getElementById('live'), troubleEl = document.getElementById('trouble');
  var q = new URLSearchParams(location.search), rest = st.rest || null, pad = null, lastFocus = null, just = '', lastLog = 0, lastSet = '', stopped = false;
  function setRest(r) { rest = r; st.rest = r; }
  function isDate(d) { return /^\d{4}-\d\d-\d\d$/.test(d || ''); }
  function S() { var s = G.get(st.date); if (!s) { st.date = G.mainDay(); st.screen = 'home'; s = G.get(st.date); } return s; }
  // where the app opens: the day an address asks for (the PC's links and the history), the session he is in, else the front page
  function where() {
    var d = q.get('d'), away = st.on !== G.today() && Date.now() - (st.at || 0) > 3 * 3600e3;
    if (away || !st.date) { st.date = G.mainDay(); st.screen = 'home'; st.fin = 0; setRest(null); }
    if (q.get('v') === 'history') st.screen = 'history'; else if (q.get('home')) st.screen = 'home';
    if (isDate(d)) { if (G.get(d)) { if (st.date !== d) st.fin = 0; st.date = d; st.screen = q.get('s') ? 'session' : 'home'; } else window.GymNote = { kind: 'bad', text: 'There is no session on ' + G.NAMES[G.dow(d)] + ' ' + G.dmy(d) + '.' }; }
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function say(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }
  function toast(t) { var o = document.querySelector('.toast'); if (o) o.remove(); var e = document.createElement('div'); e.className = 'toast'; e.textContent = t; document.body.appendChild(e); say(t); setTimeout(function () { e.remove(); }, 3600); }

  function render(top) { draw(top); tickClock(); kept(); }
  function draw(top) {
    var y = window.scrollY, ss = S(), foc = document.activeElement && stage.contains(document.activeElement) ? keyOf(document.activeElement) : '';
    document.body.dataset.screen = st.screen;
    stage.innerHTML = st.screen === 'session' ? V.pages.session(ss) : st.screen === 'finish' ? finishHtml(ss) : st.screen === 'history' ? historyHtml() : st.screen === 'settings' ? settingsHtml() : X.pages[st.screen] ? X.pages[st.screen]() : V.pages.home(ss);
    window.scrollTo(0, top ? 0 : y); if (foc) { var b = stage.querySelector(foc); if (b) b.focus({ preventScroll: true }); }
    if (just) { var j = stage.querySelector('.tick[data-tick="' + just + '"]'); if (j) j.classList.add('pop'); just = ''; }
  }
  // keeps everything after each press; when the phone refuses, a line stays on the screen until it works again
  // refused because another window saved this day: what is saved is drawn at once, so his next press is on what he sees
  function kept() { st.on = G.today(); st.at = Date.now(); var bad = G.keep(); if (G.late()) { closeSheet(); just = ''; if (st.screen === 'finish') st.screen = 'session'; draw(); G.keep(); } troubleEl.hidden = !bad; troubleEl.textContent = bad ? 'Not kept. ' + bad : ''; if (G.problem()) stop(); return bad; }
  function stop() {
    if (stopped) return; stopped = true; closeSheet(); restEl.hidden = true; var blocked = G.problem() === 'blocked';
    document.body.dataset.screen = 'stop'; stage.innerHTML = '<main class="finish"><h1>' + (blocked ? 'This phone is not letting the app keep anything' : 'The saved sessions cannot be read') + '</h1><p>' + (blocked ? 'Private browsing is the usual reason. Open the app from its icon, or in an ordinary window.' : 'Nothing was changed and nothing will be written over them. Do not delete the app or clear the website data. Send a copy to the computer first.') + '</p>' + (blocked ? '' : '<button class="go" data-copyraw="1">Send a copy</button>') + '<button class="line" data-again="1">Try again</button></main>';
  }
  function keyOf(el) { var r = ''; Array.prototype.forEach.call(el.attributes, function (a) { if (!r && /^data-(tick|num|warm|more|go|view|pm|toggle|act|day|q|shoe|e|soft|editday)$/.test(a.name)) r = '[' + a.name + '="' + a.value + '"]'; }); return r; }

  // ---- clock and rest
  function clockWord(ss) { if (!ss.start) return '0:00'; var s = ((ss.end && !ss.again ? Date.parse(ss.end) : Date.now()) - Date.parse(ss.start)) / 1000; return s >= 0 && s < 6 * 3600 ? mmss(s) : ''; }
  function tickClock() {
    if (stopped) return; var ss = S(), c = document.querySelector('[data-clock]'); if (c) c.textContent = clockWord(ss);
    if (!rest || st.screen !== 'session') { restEl.hidden = true; document.body.classList.remove('resting'); return; }
    var left = Math.ceil((rest.end - Date.now()) / 1000);
    if (restEl.hidden) { restEl.innerHTML = '<i></i><b></b><button data-rest="-15" aria-label="15 seconds less">−15</button><button data-rest="15" aria-label="15 seconds more">+15</button><button data-rest="skip">Skip</button>'; restEl.hidden = false; document.body.classList.add('resting'); }
    if (left <= 0) { if (!rest.rung) { rest.rung = Date.now(); say('Rest is over'); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {} } if (Date.now() - rest.rung > 8000 || Date.now() - rest.end > 60000) { setRest(null); kept(); return tickClock(); } }
    restEl.querySelector('b').textContent = left > 0 ? mmss(left) : 'Go'; restEl.querySelector('i').style.transform = 'scaleX(' + Math.max(0, Math.min(1, left / rest.total)) + ')';
  }
  setInterval(tickClock, 250);
  function startRest(x) { if (x.rest > 0) setRest({ end: Date.now() + x.rest * 1000, total: x.rest, rung: 0 }); }

  // ---- log a set
  function log(i, j) {
    var ss = S(), x = ss.steps[i], z = x.sets[j];
    if (Date.now() - lastLog < 350 && lastSet === i + ':' + j) return;   // the second half of a double tap on this set; another set counts at once
    if (z.done) { z.done = false; setRest(null); render(); return; }
    var need = G.lacks(x, z); if (need) { openPad(i, j, need, true); return; }
    z.done = true; lastLog = Date.now(); lastSet = i + ':' + j; G.stamp(ss); just = i + ':' + j; startRest(x); var all = G.isDone(x), n = G.nextStep(ss); if (n < 0) setRest(null);
    say(V.what(x, j) + ' logged' + (all ? ', ' + x.name + ' finished' : ''));
    render(); reveal();
  }
  // keeps the next set in view after a tick: moves only when it is hidden behind the top or the rest bar
  function reveal() { var r = stage.querySelector('.row.next') || stage.querySelector('.go.end'); if (!r) return; var b = r.getBoundingClientRect(), h = stage.querySelector('.warn'), top = h ? h.getBoundingClientRect().bottom : 0, bot = innerHeight - (restEl.hidden ? 12 : restEl.offsetHeight + 12), ex = r.closest('[data-ex]'); if (b.bottom <= bot && b.top >= top) return; var t = b.top >= top && ex ? ex.getBoundingClientRect() : b, d = b.top < top ? b.top - top - 60 : Math.max(b.bottom - bot + 8, Math.min(t.top - top, b.bottom - bot + 160)); window.scrollBy({ top: d, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }

  // ---- sheets
  // onclick on the dark edge does nothing itself: without it (or a button) Safari on an iPhone sends no click for a plain area, and a tap beside the sheet does nothing
  function showSheet(html, label) { if (sheet.hidden) lastFocus = document.activeElement; sheet.innerHTML = '<div class="veil" data-veil onclick="void 0"></div><div class="panel" role="dialog" aria-modal="true" aria-label="' + esc(label) + '" tabindex="-1">' + html + '</div>'; sheet.hidden = false; stage.inert = true; restEl.inert = true; sheet.querySelector('.panel').focus({ preventScroll: true }); }
  function closeSheet() { if (sheet.hidden) return; sheet.hidden = true; sheet.innerHTML = ''; stage.inert = false; restEl.inert = false; pad = null; if (lastFocus) { var k = keyOf(lastFocus), b = document.contains(lastFocus) ? lastFocus : k && stage.querySelector(k); if (b) b.focus({ preventScroll: true }); } }
  function head(t) { return '<div class="sh"><h2>' + esc(t) + '</h2><button class="txt" data-close>Close</button></div>'; }

  // the number pad: one or more figures, a step down and up, digits. fields: { k, name, step, get, set }
  function openPad(i, j, k, ask) {
    var x = S().steps[i], z = x.sets[j], F = [];
    if (x.kind === 'run') F = [['sec', 'seconds', 0.5]]; else if (x.kind === 'ride') F = [['min', 'minutes', 5], ['km', 'km', 0.5], ['hr', 'heart rate', 5]]; else { if (x.hasKg) F.push(['kg', x.each ? 'kg each' : 'kg', x.step]); F.push(['v', x.unit === 'sec' ? 'seconds' : 'reps', x.unit === 'sec' ? 5 : 1]); }
    pad = { title: x.kind === 'ride' ? x.name : x.name + ', ' + V.what(x, j).toLowerCase(), ask: ask ? (k !== 'kg' ? 'Type how many you did' : x.sets.some(function (o, n) { return n > j && !o.done && !o.typed; }) ? (x.backoff && z.test && j === 0 ? 'Type the weight once; the next sets take 80% of it' : 'Type the weight once; later sets copy it') : 'Type the weight') : '', fields: F.map(function (a) { return { k: a[0], name: a[1], step: a[2], v: f(z[a[0]]), old: f(z[a[0]]) }; }), at: 0, fresh: true, ok: z.done ? 'Keep' : x.kind === 'ride' ? 'Log ride' : 'Log ' + V.what(x, j).toLowerCase(), keep: !z.done,
      done: function (alsoLog) { var w = pad.fields.filter(function (a) { return a.k === 'kg'; })[0], ref = w ? Math.max.apply(null, [G.n0(w.old), G.n0(z.last && z.last.kg)].concat(x.sets.map(function (o) { return o.done ? G.n0(o.kg) : 0; }))) : 0; if (w && w.v !== w.old && pad.sure !== w.v && G.far(G.n0(w.v), ref)) { pad.sure = w.v; pad.at = pad.fields.indexOf(w); pad.fresh = true; pad.ask = 'That is ' + f(G.n0(w.v) - ref) + ' kg more than before. Press it again if it is right.'; drawPad(); return; } pad.fields.forEach(function (a) { if (a.v !== a.old) G.setNum(x, j, a.k, a.v === '' ? '' : G.n0(a.v)); }); var need = alsoLog && !z.done && G.lacks(x, z); if (need) { pad.fields.forEach(function (a, n) { a.old = a.v; if (a.k === need) pad.at = n; }); pad.fresh = true; pad.ask = need === 'kg' ? 'The weight is still blank' : 'The number is still blank'; drawPad(); return; } closeSheet(); if (alsoLog && !z.done) log(i, j); else render(); } };
    pad.fields.forEach(function (a, n) { if (a.k === k) pad.at = n; }); drawPad();
  }
  function onePad(title, name, step, v, done, note) { pad = { title: title, ask: note || '', fields: [{ k: 'x', name: name, step: step, v: f(v), old: f(v) }], at: 0, fresh: true, ok: 'Keep', done: function () { done(pad.fields[0].v === '' ? '' : G.n0(pad.fields[0].v)); } }; drawPad(); }
  function drawPad() {
    var a = pad.fields[pad.at], keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'];
    showSheet('<div class="sh"><h2>' + esc(pad.title) + '</h2><button class="txt" data-close>Cancel</button></div>' + (pad.ask ? '<p class="ask">' + esc(pad.ask) + '</p>' : '') + '<div class="pf">' + pad.fields.map(function (b, n) { return '<button data-pf="' + n + '"' + (n === pad.at ? ' aria-current="true"' : '') + '><b>' + (b.v === '' ? '–' : esc(b.v)) + '</b><small>' + esc(b.name) + '</small></button>'; }).join('') + '</div><div class="ps"><button data-step="-1">− ' + a.step + '</button><button data-step="1">+ ' + a.step + '</button></div><div class="keys">' + keys.map(function (k) { return '<button data-key="' + k + '"' + (k === 'del' ? ' aria-label="Delete"' : '') + '>' + (k === 'del' ? '⌫' : k) + '</button>'; }).join('') + '</div><div class="pe">' + (pad.keep ? '<button class="line" data-pok="0">Only change it</button>' : '') + '<button class="go" data-pok="1">' + esc(pad.ok) + '</button></div>', pad.title);
  }
  function press(k) { var a = pad.fields[pad.at]; if (k === 'del') a.v = pad.fresh ? '' : a.v.slice(0, -1); else if (k === '.') a.v = pad.fresh ? '0.' : a.v.indexOf('.') < 0 ? (a.v || '0') + '.' : a.v; else a.v = pad.fresh ? k : (a.v + k).replace(/^0(\d)/, '$1').slice(0, 6); pad.fresh = false; drawPad(); }

  function chart(h, x) {
    var w = h.some(function (s) { return s.sets.some(function (z) { return +z.kg > 0; }); }), val = function (s) { return Math.max.apply(null, s.sets.map(function (z) { return w ? G.n0(z.kg) : G.n0(z.reps) || G.n0(z.sec); })); }, hs = h.slice(-8), vs = hs.map(val), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), r = hi - lo || 1, P = vs.map(function (v, i) { return [hs.length === 1 ? 160 : 20 + i * 280 / (hs.length - 1), hi === lo ? 45 : 70 - (v - lo) / r * 46]; });
    return '<svg class="chart" viewBox="0 0 320 90" role="img" aria-label="Best set, last ' + hs.length + ' sessions: ' + vs.map(f).join(', ') + '"><polyline points="' + P.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '"/>' + P.map(function (p, i) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4"/><text x="' + p[0].toFixed(1) + '" y="' + (p[1] - 10).toFixed(1) + '">' + f(vs[i]) + '</text>'; }).join('') + '</svg><ul class="past">' + hs.slice().reverse().map(function (s) { return '<li><span>' + G.dmy(s.date) + '</span><span>' + s.sets.map(function (z) { return (+z.kg > 0 ? f(z.kg) + ' × ' : '') + (f(z.reps) || f(z.sec) + ' s'); }).join(', ') + '</span></li>'; }).join('') + '</ul>';
  }
  function more(i) {
    var x = S().steps[i], h = '', b = [];
    if (x.kind === 'lift') {
      if (!x.testOnly) b.push('<button data-add="' + i + '">Add a set</button>');
      if (x.notch) b.push('<button data-notch="' + i + ':' + (x.notch.dir * (x.notch.step || G.equip('cableStep'))) + '">' + (x.notch.dir > 0 ? 'One notch up, +' : 'One notch down, −') + f(x.notch.step || G.equip('cableStep')) + ' kg</button>');
      if (x.db) b.push('<button data-max="' + i + '">This is my heaviest dumbbell</button>');
      if (x.key === 'pullup') b.push('<button data-pull="' + i + '">Change to ' + (x.name.indexOf('Bar row') < 0 ? 'bar row' : 'pull-up') + '</button>');
      if (x.leftNow != null) b.push('<button data-left="' + i + '">Could still do<b>' + x.leftNow + ' more</b></button>');
      var j = G.nextSet(x); if (j < 0) j = x.sets.length - 1; b.push('<button data-warm="' + i + ':' + j + '">Set ' + (j + 1) + (x.sets[j].warm ? ' counts again' : ' is a warm-up') + '</button>');
    }
    if (x.kind === 'run') x.sets.forEach(function (z, j) { b.push('<button data-shoe="' + i + ':' + j + '">Run ' + (j + 1) + '<b>' + ({ shoes: 'Running shoes', barefoot: 'Barefoot', 'barefoot shoes': 'Barefoot shoes' })[z.shoe] + '</b></button>'); });
    if (x.orig && x.id !== 'runs-bike') b.push('<button data-unsoft="' + i + '">Back to ' + esc(x.orig.name) + '</button>');
    if (x.kind === 'run' || x.id === 'runs-bike') b.push('<button data-bike="' + i + '">' + (x.orig ? 'I ran after all' : 'I did the easy bike instead') + '</button>');
    if (x.kind === 'ride' && x.hr[0] != null) ['Heart rate from', 'Heart rate to'].forEach(function (a, n) { b.push('<button data-hrs="' + i + ':' + n + '">' + a + '<b>' + x.hr[n] + '</b></button>'); });
    if (x.kind === 'ride' && x.efforts) [['n', 'Hard efforts'], ['len', 'Minutes each'], ['easy', 'Easy minutes between']].forEach(function (a) { b.push('<button data-eff="' + i + ':' + a[0] + '">' + a[1] + '<b>' + x.efforts[a[0]] + '</b></button>'); });
    if (b.length) h += '<div class="menu">' + b.join('') + '</div>';
    if (x.kind === 'lift') { var hs = G.hist(x.key); h += '<h3>Past sessions</h3>' + (hs.length ? chart(hs, x) : '<p>None yet.</p>'); }
    h += '<h3>Notes</h3><ul class="notes">' + (x.full !== x.name ? '<li>' + esc(x.full) + '.</li>' : '') + x.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>';
    showSheet(head(x.name) + h, x.name);
  }
  // the gentler exercise: today only, or on this day from now on
  function soft(i) {
    if (G.doneN(S().steps[i])) return toast('You have ticked sets of this one. Take those back first.');
    var ss = S(), x = ss.steps[i], n = G.softName(x, ss.src), e = D.TWIN[x.p] ? D.ex(D.TWIN[x.p]) : null, to = x.own ? x.soft : e && e.back, always = to && x.item != null && D.day(ss.dow) && ss.plan === JSON.stringify(D.day(ss.dow));
    showSheet(head(n) + '<p class="ask">In place of ' + esc(x.name) + ', which loads the lower back.</p><div class="pe col"><button class="go" ' + (x.kind === 'run' ? 'data-bike="' : 'data-softnow="') + i + '">Today only</button>' + (always ? '<button class="line" data-softplan="' + i + ':' + to + '">Every ' + G.NAMES[ss.dow] + ' from now on</button>' : '') + '<button class="line" data-close>Keep ' + esc(x.name) + '</button></div>', n);
  }
  function mode() {
    var ss = S(), nm = function (k) { return G.namesOf(ss.date, k); }, sw = nm('swap'), o = [['full', 'Back 0 to 2. Everything as written.'], ['swap', 'Back 3. Gentler exercises today.'], ['minimum', 'Short of time. The first lifts only.'], ['walk', 'Back 4 to 6. A walk or an easy ride.']]; if (ss.src === 3) o[2][1] = 'Short of time. A 20-minute ride.'; if (ss.src === 5) o[2][1] = 'Short of time. A short bike session.';
    o[1][2] = sw.length ? sw.join(', ') : 'Nothing to swap, only go more gently'; o[2][2] = ss.src ? nm('minimum').join(', ') : ''; if (!ss.src) o.splice(2, 1);   // the short version belongs to the programme's days
    showSheet(head('Today’s version') + '<div class="menu two">' + o.map(function (a) { return '<button data-kept="' + a[0] + '" aria-pressed="' + (ss.kept === a[0]) + '">' + G.KEPT[a[0]] + '<small>' + a[1] + '</small>' + (a[2] ? '<small>Today: ' + esc(a[2]) + '</small>' : '') + '</button>'; }).join('') + '</div><p class="ask">Any of these counts as training today. Sets you logged stay. Back at 7 or more, or a numb or weak leg: stop, see a doctor or physiotherapist.</p>', 'Today’s version');
  }

  // ---- the end: at most one question on the screen, then the result
  function questions(ss) { var a = [], run = ss.steps.filter(function (x) { return x.kind === 'run' && G.doneN(x); })[0]; a.push('pain'); if (run) { a.push('tight'); if (run.sets.some(function (z) { return z.done && z.shoe !== 'shoes'; })) a.push('foot'); } if (ss.dow === G.bodyDay()) a.push('body'); a.push('sum'); return a; }
  function finish(sure) {
    var ss = S(); if (!G.counts(ss).done) { toast('Tick a set first.'); return; }
    var open_ = 0, blank_ = 0; ss.steps.forEach(function (x) { if (G.doneN(x)) x.sets.forEach(function (z) { if (!z.done && !z.warm) { open_++; if (G.lacks(x, z)) blank_++; } }); });
    if (open_ && !sure) { showSheet('<div class="sh"><h2>' + open_ + (open_ === 1 ? ' set is' : ' sets are') + ' not ticked</h2></div><p class="ask">Did you do ' + (open_ === 1 ? 'it' : 'them') + '?' + (blank_ ? ' ' + blank_ + (blank_ === 1 ? ' has' : ' have') + ' no number, so ' + (blank_ === 1 ? 'it is' : 'they are') + ' left out unless you type it.' : '') + '</p><div class="pe col"><button class="go" data-fin="yes">Yes, tick and finish</button><button class="line" data-fin="no">No, leave out and finish</button><button class="line" data-close>Back to the session</button></div>', 'Sets not ticked'); return; }
    G.finish(ss); setRest(null); st.fin = 0; st.screen = 'finish'; render(true);
  }
  function finishHtml(ss) {
    var Q = questions(ss), k = Q[Math.min(st.fin || 0, Q.length - 1)], h = '', skip = '<button class="line" data-q="next">Skip</button>';
    if (k === 'pain') h = '<h1>How is your back now?</h1><p>0 is no pain, 10 is the worst.</p><div class="pain">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) { return '<button data-q="pain:' + n + '" aria-pressed="' + (ss.pain === n) + '">' + n + '</button>'; }).join('') + '</div>' + skip;
    if (k === 'tight') h = '<h1>Tight thighs or calves after the runs?</h1><p>No answer counts as yes.</p><div class="yn"><button data-q="tight:no">No</button><button data-q="tight:yes">Yes</button></div>' + skip;
    if (k === 'foot') h = '<h1>Foot, calf or Achilles pain?</h1><p>No answer counts as yes: next Monday in shoes.</p><div class="yn"><button data-q="foot:no">No</button><button data-q="foot:yes">Yes</button></div>' + skip;
    if (k === 'body') { var B = [['kg', 'Weight', 'kg'], ['waist', 'Waist', 'cm'], ['rhr', 'Resting heart rate', 'bpm']]; if (!G.past().some(function (r) { return r.body && r.body.height; })) B.push(['height', 'Height', 'cm']); var LB = G.lastBody(ss.date); h = '<h1>' + (ss.dow === 1 ? 'Monday numbers' : 'This week’s numbers') + '</h1><p>Only if you measured today.' + (LB ? ' Last time was ' + G.dmy(LB.date) + '.' : '') + '</p><div class="menu">' + B.map(function (b) { return '<button data-body="' + b[0] + '"><span>' + b[1] + (LB && LB.b[b[0]] != null && LB.b[b[0]] !== '' ? '<small>last ' + f(LB.b[b[0]]) + ' ' + b[2] + '</small>' : '') + '</span><b>' + (ss.body[b[0]] != null ? f(ss.body[b[0]]) + ' ' + b[2] : 'Add') + '</b></button>'; }).join('') + '</div><button class="go" data-q="next">Continue</button>'; }
    if (k === 'sum') { var m = G.summary(ss), T = [['Time', m.secs != null && m.secs < 6 * 3600 ? mmss(m.secs) : 'Not known'], ['Sets', m.sets]]; if (m.runs) T.push(['Runs', m.runs]); if (m.kg) T.push(['Lifted', m.kg.toLocaleString('en-GB') + ' kg']); if (m.rides) T.push(['Ridden', m.km ? m.km + ' km' : m.rides + (m.rides === 1 ? ' ride' : ' rides')]); if (!m.sets) T.splice(1, 1);
      h = '<h1>' + G.NAMES[ss.dow] + ' done</h1><p>' + (m.news.length ? '' : 'No new best this time.') + '</p>' + (m.news.length ? '<ul class="best">' + m.news.map(function (n) { return '<li>New best: ' + esc(n) + '</li>'; }).join('') + '</ul>' : '') + '<dl class="tot">' + T.map(function (t) { return '<div><dt>' + t[0] + '</dt><dd>' + t[1] + '</dd></div>'; }).join('') + '</dl><p>' + (G.trouble() ? 'Not kept on this phone: see the line below.' : 'Kept on this phone.' + (sync() ? ' It goes to the computer by itself; the Gym page there shows if it arrived.' : ' To send it to the computer: Settings, Send by hand.')) + '</p><button class="go" data-q="done">Done</button>'; }
    return '<main class="finish"><button class="ic" data-q="back" aria-label="Back">' + I.back + '</button>' + h + '</main>';
  }
  function sync() { return !!(window.GymSync && window.GymSync.on()); }
  function ride(c) { var km = +c.km > 0 ? +c.km : 0, min = +c.min > 0 ? +c.min : 0; return [min ? f(min) + ' min' : '', km ? f(Math.round(km * 10) / 10) + ' km' : '', km && min ? f(Math.round(km / min * 600) / 10) + ' km/h' : '', +c.hr > 0 ? f(c.hr) + ' bpm' : ''].filter(Boolean).join(', '); }
  function pieces(r) { var n = (r.exercises || []).length, a = []; if (n) a.push(n + (n === 1 ? ' exercise' : ' exercises')); if (r.runs && (r.runs.done || (r.runs.ran || []).some(Boolean))) a.push('runs'); (r.cardio || []).forEach(function (c) { a.push((c.name ? c.name.toLowerCase() : 'ride') + ' ' + ride(c)); }); if (r.painAfter != null) a.push('back ' + r.painAfter); return a.join(', ') || 'Nothing ticked'; }
  function historyHtml() {
    var p = G.past(), o = G.old(), u = G.oldUnsent().length;
    return '<main class="sub-page"><header class="hh"><button class="ic" data-act="home" aria-label="Back to the front page">' + I.back + '</button><h1>History</h1></header>' + (p.length ? '<ul class="hist">' + p.map(function (r) { return '<li><button data-past="' + esc(r.date) + '"><b>' + G.NAMES[G.dow(r.date)] + ' ' + G.dmy(r.date) + '</b><small>' + esc(pieces(r)) + (G.has(r) && !G.isSent(r) ? ', not sent' : '') + '</small></button></li>'; }).join('') + '</ul>' : '<p class="none">Nothing saved on this phone yet.</p>') + (G.oldBad() ? '<h2>Old plan</h2><p class="none">The old workouts cannot be read. They were not changed.</p>' : '') + (o.length ? '<h2>Old plan</h2>' + (u ? '<button class="line flush" data-sendold="1">Send ' + u + ' old ' + (u === 1 ? 'workout' : 'workouts') + ' to the computer</button>' : '') + '<ul class="hist">' + o.slice(0, 80).map(function (r) { var top = (r.exercises || []).filter(function (e) { return e.lift; }).map(function (e) { var t = 0, n = 0; (e.sets || []).forEach(function (z) { if (!z.warm && +z.kg >= t) { t = +z.kg; n = z.reps; } }); return e.name + ' ' + f(t) + ' × ' + n; }); return '<li><div><b>' + G.dmy(r.date) + '</b><small>' + esc([r.day, pieces(r)].concat(top).filter(Boolean).join(', ')) + '</small></div></li>'; }).join('') + '</ul>' : '') + '</main>';
  }
  function pastSheet(d) {
    var r = G.past().filter(function (x) { return x.date === d; })[0]; if (!r) return; var set = function (z) { return (+z.kg > 0 ? f(z.kg) + ' × ' : '') + (f(z.reps) || (f(z.sec) ? f(z.sec) + ' s' : '–')); };
    var R = r.runs, secs = R ? (R.secs || []).filter(function (x) { return +x > 0; }) : [], len = r.start && r.end ? (Date.parse(r.end) - Date.parse(r.start)) / 1000 : 0;
    showSheet(head(G.NAMES[G.dow(d)] + ' ' + G.dmy(d)) + '<ul class="past">' + (R && (R.done || (R.ran || []).some(Boolean)) ? '<li><span>Runs</span><span>' + (R.ran ? R.ran.filter(Boolean).length + ' of ' : '') + R.runs + ' × ' + esc(R.dist) + (secs.length ? ', ' + secs.map(f).join(', ') + ' s' : '') + '</span></li>' : R && R.swap ? '<li><span>Runs</span><span>easy bike instead</span></li>' : '') + (r.exercises || []).map(function (e) { return '<li><span>' + esc(e.name) + '</span><span>' + (e.sets || []).map(set).join(', ') + '</span></li>'; }).join('') + (r.cardio || []).map(function (c) { return '<li><span>' + esc(c.name || 'Ride') + '</span><span>' + ride(c) + '</span></li>'; }).join('') + (r.painAfter != null ? '<li><span>Back after</span><span>' + r.painAfter + ' of 10</span></li>' : '') + (len > 0 && len < 6 * 3600 ? '<li><span>Time</span><span>' + mmss(len) + '</span></li>' : '') + (r.body ? [['kg', 'Weight', 'kg'], ['waist', 'Waist', 'cm'], ['rhr', 'Resting heart rate', 'bpm']].map(function (b) { return r.body[b[0]] ? '<li><span>' + b[1] + '</span><span>' + f(r.body[b[0]]) + ' ' + b[2] + '</span></li>' : ''; }).join('') : '') + '</ul><button class="line flush" data-openday="' + d + '">Change this session</button>', 'Session');
  }
  var EQ = [['handle', 'Empty dumbbell handle', 1], ['dbMax', 'Heaviest dumbbell', 5], ['dbStep', 'Dumbbell step', 5], ['cableStep', 'Cable notch', 0.5]];
  function settingsHtml() {
    var on = sync(), un = G.past().filter(function (r) { return G.has(r) && !G.isSent(r); }), food = window.GymSync ? window.GymSync.food() : { on: false }, wait = !!window.GymSync && window.GymSync.daysWait(), line = !wait && !G.past().some(G.has) && !(on && food.on && food.any) ? 'Nothing is saved on this phone yet.' : on ? (un.length && window.GymSync.line().kind === 'ok' ? 'Today’s session goes when you press Finish.' : window.GymSync.line().text) : un.length ? un.length + (un.length === 1 ? ' session is' : ' sessions are') + ' not sent yet.' : wait ? 'Your changed days are not sent yet.' : 'Everything saved was sent, not confirmed by the PC.', alone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
    return '<main class="sub-page"><header class="hh"><button class="ic" data-act="home" aria-label="Back to the front page">' + I.back + '</button><h1>Settings</h1></header><h2>Equipment</h2><div class="menu">' + EQ.map(function (e) { var v = G.equip(e[0]); return '<button data-eq="' + e[0] + '">' + e[1] + '<b>' + (v === '' ? 'Not set' : f(v) + ' kg') + '</b></button>'; }).join('') + '<button data-pull="s">Pulling exercise<b>' + G.pullName() + '</b></button></div><h2 id="pc">Computer</h2><p class="none" id="sentLine">' + esc(line) + '</p>' + (on ? '' : '<label for="syncLink">Paste the link from the computer once. Gym, your days and food then go by themselves.</label><input id="syncLink" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="line flush" data-connect="1">Use this link</button>') + (window.GymSync ? '<div class="menu"><button data-foodout="' + (food.on ? 0 : 1) + '" aria-pressed="' + food.on + '">Send food too<b>' + (food.on ? 'On' : 'Off') + '</b></button></div><p class="wk">It goes through your own private Google form, like your sessions. Nothing comes back to this phone.</p>' + (food.big ? '<p class="wk">One food record is too long to go by itself. Copy to the computer, in Food, has it.</p>' : '') : '') + '<button class="line flush" data-send="1">Send by hand</button>' + (alone ? '' : '<h2>Phone</h2><p class="none">iPhone: Share, then Add to Home Screen. It then opens with no signal.</p>') + '</main>';
  }
  // one file, through the phone's share sheet; without one it is downloaded and he says whether it arrived
  function give(name, text, sent) {
    var file, done = function () { var bad = sent ? sent() : ''; toast(bad || 'Sent.'); if (!stopped) render(); }; try { file = new File([text], name, { type: 'application/json' }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: name }).then(done, function (e) { if (e && e.name !== 'AbortError') toast('Not sent. Your sessions are still on this phone.'); }); return; }
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); if (!sent) return; giving = done;
    showSheet('<div class="sh"><h2>Did the file reach the computer?</h2></div><p class="ask">It was downloaded as ' + esc(name) + '. It belongs in OneDrive, Life, Health, Gym, Phone log.</p><div class="pe col"><button class="go" data-given="yes">Yes</button><button class="line" data-given="no">Not yet</button></div>', 'File downloaded');
  }
  var giving = null;

  // ---- every press
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button,[data-close],[data-veil]'); if (!b) return; var d = b.dataset, a, x; if (stopped && !d.again && !d.copyraw) return; var ss = stopped ? null : S();
    if (d.veil != null) { if (pad && pad.fields.some(function (q3) { return q3.v !== q3.old; })) return pad.done(false); return closeSheet(); }
    if (Date.now() - lastLog < 350 && d.warm && d.warm === lastSet) return;
    if (d.again) return location.reload();
    if (d.copyraw) return give('gym-copy-' + G.today() + '.json', G.raw(), null);
    if (d.given) { closeSheet(); if (d.given === 'yes' && giving) giving(); giving = null; return; }
    if (d.send) { var fl = G.fileOf(); if (!fl.n) return toast('Nothing is saved yet.'); return give('training-' + G.today() + '.json', fl.text, function () { return G.markSent(fl.was); }); }
    if (d.sendold) { var ol = G.oldUnsent(); return give('gym ' + G.today() + '.json', JSON.stringify({ app: 'gym-log', v: 1, made: new Date().toISOString(), sessions: ol }, null, 1), function () { return G.markOldSent(ol.map(function (x2) { return x2.id; })); }); }
    if (d.foodout) { if (!window.GymSync.foodSwitch(d.foodout === '1')) return toast('This phone could not keep it (its storage is full or blocked).'); if (d.foodout === '1') window.GymSync.flush(); return render(); }
    if (d.connect) { var rr = window.GymSync.connect(document.getElementById('syncLink').value); if (rr.kind === 'ok') window.GymSync.flush(); render(); return toast(rr.text); }
    if (d.openday) { closeSheet(); if (!G.get(d.openday)) return; st.date = d.openday; st.fin = 0; st.screen = 'session'; setRest(null); return render(true); }
    if (d.close != null) return closeSheet();
    if (d.e) return X.press(d.e);
    if (d.go) { if (d.go === 'edit' && D.day((st.edit || {}).dow) == null) d = { go: 'days' }; if (d.go === 'home' && st.screen === 'days') st.date = G.mainDay(); st.screen = d.go; return render(true); }
    if (d.editday) { X.open(+d.editday, d.from || 'home'); st.screen = 'edit'; return render(true); }
    if (d.soft) return soft(+d.soft);
    if (d.softnow) { a = G.soften(ss, +d.softnow); closeSheet(); render(); return a ? toast(a) : undefined; }
    if (d.asked) { x = ss.steps[+d.asked]; if (G.isDone(x)) return toast('Every set is ticked.'); G.takeAsked(x); return render(); }
    if (d.unsoft) { x = ss.steps[+d.unsoft]; if (G.doneN(x)) { closeSheet(); return toast('You have ticked sets of this one. Take those back first.'); } G.soften(ss, +d.unsoft); closeSheet(); return render(); }
    if (d.softplan) { a = d.softplan.split(':'); x = ss.steps[+a[0]]; var np = D.replace(ss.dow, x.item, a[1]); closeSheet(); render(); return toast(np || 'Changed on every ' + G.NAMES[ss.dow] + '. Undo is in My days.'); }
    if (d.act) { if (d.act === 'start') { st.screen = 'session'; render(true); reveal(); } else if (d.act === 'finish') finish(); else if (d.act === 'mode') mode(); else if (d.act === 'link') { window.GymNote = null; st.screen = 'settings'; render(true); document.getElementById('pc').scrollIntoView(); } else { if (d.act !== 'home') window.GymNote = null; st.screen = d.act; render(true); } return; }
    if (d.day) { st.date = d.day; st.fin = 0; setRest(null); render(); return; }
    if (d.tick) { a = d.tick.split(':'); return log(+a[0], +a[1]); }
    if (d.num) { a = d.num.split(':'); return openPad(+a[0], +a[1], a[2]); }
    if (d.pm) { a = d.pm.split(':'); x = ss.steps[+a[0]]; G.setNum(x, +a[1], a[2], Math.max(0, Math.round((G.n0(x.sets[+a[1]][a[2]]) + parseFloat(a[3])) * 100) / 100)); return render(); }
    if (d.warm) { a = d.warm.split(':'); x = ss.steps[+a[0]]; x.sets[+a[1]].warm = !x.sets[+a[1]].warm; closeSheet(); toast('Set ' + (+a[1] + 1) + (x.sets[+a[1]].warm ? ' is a warm-up, it does not count.' : ' counts again.')); return render(); }
    if (d.more) return more(+d.more);
    if (d.rest) { if (d.rest === 'skip') setRest(null); else if (rest) { rest.end = Math.max(Date.now(), Math.max(rest.end, d.rest > 0 ? Date.now() : 0) + d.rest * 1000); rest.rung = 0; rest.total = Math.max(rest.total, (rest.end - Date.now()) / 1000); } kept(); return tickClock(); }
    if (d.kept) { G.setKept(ss, d.kept); closeSheet(); return render(true); }
    if (d.add) { G.addSet(ss.steps[+d.add]); closeSheet(); return render(); }
    if (d.notch) { a = d.notch.split(':'); x = ss.steps[+a[0]]; x.sets.forEach(function (z) { if (!z.done && z.kg !== '') { z.kg = Math.max(0, Math.round((G.n0(z.kg) + parseFloat(a[1])) * 100) / 100); z.typed = z.mine = true; } }); closeSheet(); return render(); }
    if (d.max) { x = ss.steps[+d.max]; var m = Math.max.apply(null, x.sets.map(function (z) { return G.n0(z.kg); })); if (m) toast(G.setEquip('dbMax', m) || 'Heaviest dumbbell: ' + f(m) + ' kg each.'); else toast('Type the weight you used first.'); closeSheet(); return render(); }
    if (d.pull) { var to2 = d.pull === 's' ? (G.pullName() === 'Pull-up' ? 'Bar row' : 'Pull-up') : ss.steps[+d.pull].name.indexOf('Bar row') < 0 ? 'Bar row' : 'Pull-up', bp = G.setPull(to2, d.pull === 's' ? null : ss); if (bp) toast(bp); if (d.pull === 's') G.refill(); closeSheet(); return render(); }
    if (d.left) { x = ss.steps[+d.left]; return onePad('How many more could you have done?', 'more reps, in your hardest set', 1, x.leftNow, function (v) { x.leftNow = v === '' ? x.left : v; x.mine = true; closeSheet(); render(); }); }
    if (d.bike) { x = ss.steps[+d.bike]; if (x.orig) { a = G.bikeForRuns(ss, +d.bike, ''); closeSheet(); render(); return a ? toast(a) : undefined; } if (x.sets.some(function (z) { return z.done; })) return showSheet(head('Some runs are ticked') + '<p class="ask">They stay saved as runs. If you did not run them, untick them first, then choose the bike.</p>', 'Runs are ticked'); return showSheet(head('Why the bike?') + '<div class="menu">' + [['back', 'Back hurt'], ['soreness', 'Sore legs'], ['ground', 'Bad ground'], ['other', 'Another reason']].map(function (w) { return '<button data-why="' + d.bike + ':' + w[0] + '">' + w[1] + '</button>'; }).join('') + '</div>', 'Why the bike?'); }
    if (d.why) { a = d.why.split(':'); G.bikeForRuns(ss, +a[0], a[1]); closeSheet(); return render(); }
    if (d.hrs) { a = d.hrs.split(':'); x = ss.steps[+a[0]]; return onePad(x.name, +a[1] ? 'heart rate to' : 'heart rate from', 5, x.hr[+a[1]], function (v) { if (v > 0) { x.edited = x.mine = true; x.hr = x.hr.slice(); x.hr[+a[1]] = v; x.guide = x.guide.replace(/heart rate \d+ to \d+/i, function (g) { return g.slice(0, 11) + x.hr[0] + ' to ' + x.hr[1]; }); } closeSheet(); render(); }); }
    if (d.eff) { a = d.eff.split(':'); x = ss.steps[+a[0]]; return onePad(x.name, { n: 'hard efforts', len: 'minutes each', easy: 'easy minutes' }[a[1]], 1, x.efforts[a[1]], function (v) { x.edited = x.mine = true; if (v !== '') x.efforts[a[1]] = v; x.guide = G.effWord(x.efforts); closeSheet(); render(); }); }
    if (d.shoe) { a = d.shoe.split(':'); x = ss.steps[+a[0]]; var z = x.sets[+a[1]], W = ['shoes', 'barefoot shoes', 'barefoot'], to = W[(W.indexOf(z.shoe) + 1) % 3]; if (to !== 'shoes') { if (x.fw.locked) { toast(x.fw.why + '.'); return; } var n = x.sets.filter(function (o) { return o !== z && o.shoe !== 'shoes'; }).length; if (n + 1 > x.fw.cap) { toast('Only ' + x.fw.cap + ' of the ' + x.sets.length + ' runs barefoot this time.'); return; } } z.shoe = to; render(); if (!sheet.hidden) more(+a[0]); return; }
    if (d.pf) { pad.at = +d.pf; pad.fresh = true; return drawPad(); }
    if (d.step) { x = pad.fields[pad.at]; x.v = f(Math.max(0, G.n0(x.v) + (+d.step) * x.step)); pad.fresh = true; return drawPad(); }
    if (d.key) return press(d.key);
    if (d.pok) return pad.done(d.pok === '1');
    if (d.fin) { if (d.fin === 'yes') ss.steps.forEach(function (o) { if (G.doneN(o)) o.sets.forEach(function (z2) { if (!z2.warm && !G.lacks(o, z2)) z2.done = true; }); }); closeSheet(); return finish(true); }
    if (d.body) { return onePad(ss.dow === 1 ? 'Monday numbers' : 'This week’s numbers', { kg: 'kg', waist: 'cm at the navel', rhr: 'beats, on waking', height: 'cm' }[d.body], d.body === 'kg' ? 0.5 : 1, ss.body[d.body], function (v) { if (v === '') delete ss.body[d.body]; else ss.body[d.body] = v; closeSheet(); render(); }); }
    if (d.eq) { x = EQ.filter(function (e) { return e[0] === d.eq; })[0]; return onePad(x[1], 'kg', x[2], G.equip(d.eq), function (v) { if (d.eq === 'dbStep' && (!(v > 0) || v % 5)) { pad.ask = 'Use 5, 10 or 15: both ends stay the same'; drawPad(); return; } if (v === 0) { pad.ask = 'Type a number, or delete it to leave it blank'; drawPad(); return; } if (v > 0 || v === '') { var be = G.setEquip(d.eq, v); if (be) toast(be); G.refill(); } closeSheet(); render(); }, 'Used in every session not started yet'); }
    if (d.past) return pastSheet(d.past);
    if (d.q) { a = d.q.split(':'); if (a[0] === 'back') { if (st.fin > 0) st.fin--; else st.screen = 'session'; } else if (a[0] === 'done') { st.screen = 'home'; st.fin = 0; } else { if (a[0] === 'pain') ss.pain = +a[1]; if (a[0] === 'tight') ss.tight = a[1]; if (a[0] === 'foot') ss.foot = a[1]; st.fin = (st.fin || 0) + 1; } render(true); if (st.screen === 'home' || questions(ss)[st.fin || 0] === 'sum') { if (window.GymSync) window.GymSync.flush(); } return; }
  });
  document.addEventListener('keydown', function (e) { if (sheet.hidden) return; if (e.key === 'Escape') { e.preventDefault(); return closeSheet(); } if (pad && /^[0-9.]$/.test(e.key)) return press(e.key); if (pad && e.key === 'Backspace') return press('del'); if (e.key === 'Tab') { var L = sheet.querySelectorAll('button'); if (!L.length) return; if (e.shiftKey && (document.activeElement === L[0] || !document.activeElement.matches('button'))) { e.preventDefault(); L[L.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === L[L.length - 1]) { e.preventDefault(); L[0].focus(); } } });
  // back after hours: today's page, with what is saved now
  document.addEventListener('visibilitychange', function () { if (document.visibilityState !== 'visible' || stopped) return; if (!G.load()) return stop(); D.load(); if (st.on !== G.today() && Date.now() - (st.at || 0) > 3 * 3600e3) { closeSheet(); where(); render(true); } else if (sheet.hidden) render(); });
  if (window.GymSync) window.GymSync.onChange(function () { if (!stopped && sheet.hidden && (st.screen === 'settings' || st.screen === 'history')) { var i = document.getElementById('syncLink'); if (!i || !i.value) render(); } });
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
    var had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', function () { if (had && !sessionStorage.getItem('gym-reloaded')) { sessionStorage.setItem('gym-reloaded', '1'); location.reload(); } });   // a new version takes over by itself
  }
  window.GU = { v: 26 };
  if (G.v !== 26 || V.v !== 26 || (window.Fill || {}).v !== 26 || !D || D.v !== 26 || !X || X.v !== 26 || !window.GymList || (window.GymSync && window.GymSync.v !== 26) || (window.OnePress || {}).v !== 26) { window.GymHalf(); return; }   // half of a new version arrived: nothing runs until all of it is here
  if (G.problem()) return stop();
  X.start({ sheet: showSheet, close: closeSheet, head: head, pad: onePad, toast: toast, render: render, keep: kept, go: function (s) { st.screen = s; render(true); } });
  window.GymNote = G.startLink(location.hash) || (window.GymSync && window.GymSync.arrived()) || null; if (/^#(start|sync)=/.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  q = new URLSearchParams(location.search); try { localStorage.setItem('gym-last', 'gym'); } catch (e) {} where(); render(true); if (window.GymNote && st.screen !== 'home') toast(window.GymNote.text);
})();
