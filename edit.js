/* His own days on the screen (24/12/2026): "My days", one day, choosing an exercise, making one of his own. What is kept, and how, is in days.js. ui.js hands over its sheets and presses in start(). */
(function () {
  'use strict';
  var D = window.GD, G = window.GE, V = window.GV, L = window.GymList, st = G.st, esc = V.esc, I = V.I, f = G.fnum, A = null, UP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14l5-5 5 5"/></svg>';
  function mm(s) { return s >= 60 ? Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2) + ' min' : s + ' s'; }
  function lc(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function n(k, one, many) { return k + ' ' + (k === 1 ? one : many); }
  function topBar(back, t) { return '<header class="hh"><button class="ic" data-go="' + back + '" aria-label="Back">' + I.back + '</button><h1>' + esc(t) + '</h1></header>'; }
  function undo() { var w = D.last(); return w ? '<button class="line flush undo" data-e="undo"><b>Undo</b><small>' + esc(w) + '</small></button>' : ''; }
  function notes() { var a = []; if (D.bad()) a.push(D.BAD); else { if (D.close()) a.push('Runs and a deadlift are less than two days apart. For your back, keep two days between.'); } return a.map(function (t) { return '<p class="wk">' + esc(t) + '</p>'; }).join(''); }
  // the time of a weekday, and of a date ahead that has another one: "16:00 to 17:15, on 30/12 16:30 to 17:45"
  function span(d) { var a = D.day(d); return [a.start + ' to ' + D.endOf(a)].concat(D.moved(d)).join(', on '); }
  function ed() { var e = st.edit = st.edit || {}; if (e.dow == null || !D.day(e.dow)) e.dow = D.dows()[0]; return e; }

  // his days differ from the programme, or a change waits, and the phone is not linked: his calendar cannot know
  function unlinked() { var s = window.GymSync; return s && !s.on() && (!D.isPlain() || s.daysWait()) ? window.GV.unlinked('Your calendar does not follow yet: this phone is not linked to the computer.') : ''; }
  function days() {
    return '<main class="sub-page">' + topBar('home', 'My days') + undo() + unlinked() + '<ul class="hist">' + D.dows().map(function (d) { var a = D.day(d), k = D.items(d).length; return '<li><button data-e="day:' + d + '"><b>' + D.NAMES[d] + '</b><small>' + esc(D.title(d)) + ', ' + span(d) + ', ' + (k ? n(k, 'exercise', 'exercises') : 'nothing in it yet') + '</small></button></li>'; }).join('') + '</ul>' + (D.free().length && !D.bad() ? '<button class="line flush" data-e="addday">Add a day</button>' : '') + (D.isPlain() && !D.bad() ? '' : '<button class="line flush" data-e="back16">Back to my programme</button>') + (D.last() ? '<button class="line flush" data-e="log">What I changed</button>' : '') + notes() + '</main>';
  }
  // how one exercise of a day reads: his numbers, or the programme's as they stand today
  function step(d, i) { var a = stepsOf(d); return a.filter(function (x) { return x.item === i; })[0] || null; }
  function buildOf(d, more) { var t = new Date(), k = (d - t.getDay() + 7) % 7, p = function (q) { return ('0' + q).slice(-2); }, day = function (n) { var x = new Date(t.getFullYear(), t.getMonth(), t.getDate() + n); return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate()); }; if (!k && G.ended(day(0))) k = 7; return G.build(day(k + 7 * (more || 0)), 'full'); }   // the next time this day comes; today's own session, once finished, is behind him
  function stepsOf(d) { var b = buildOf(d); return b ? b.steps : []; }
  // the numbers of an ordinary week: a lighter or a test week must never become his plan
  function normal(d, i) { for (var w = 0; w < 9; w++) { var b = buildOf(d, w); if (b && b.type !== 'lighter' && b.type !== 'test') { var x = b.steps.filter(function (q) { return q.item === i; })[0]; if (x) return x; } } return step(d, i); }
  function plan() { var l = D.changes(); A.sheet(A.head('What I changed') + '<ul class="past">' + l.map(function (c) { return '<li><span>' + esc(c.what) + '</span><span>' + G.dmy(c.date) + '</span></li>'; }).join('') + '</ul>', 'What I changed'); }
  function line(it, x) {
    var e = D.exOf(it), sec = e && /sec/.test(e.count);
    if (!it.p) return e.count === 'km' ? (it.lo === it.hi ? it.lo : it.lo + ' to ' + it.hi) + ' minutes' : n(it.sets, 'set', 'sets') + ', ' + (it.lo === it.hi ? it.lo : it.lo + ' to ' + it.hi) + (sec ? ' seconds' : ' reps') + (e.side ? ' a ' + e.side : '') + (x && x.hasKg && x.sets[0].kg !== '' ? ', ' + f(x.sets[0].kg) + ' kg' + (e.each ? ' each' : '') : '') + (it.rest ? ', rest ' + mm(it.rest) : '');
    if (!x) return 'Not in this week’s programme'; if (x.kind === 'run') return x.sets.length + ' runs of ' + x.dist; if (x.kind === 'ride') return f(x.sets[0].min) + ' minutes'; return n(x.sets.length, 'set', 'sets') + ', ' + x.guide.split(',')[0] + (x.hasKg && x.sets[0].kg !== '' ? ', ' + f(x.sets[0].kg) + ' kg' : '') + ', rest ' + mm(x.rest);
  }
  function softLine(e, go) { var s = D.gentler(e); return s ? '<button class="soft" data-e="' + go + '">Loads the lower back.<b>Gentler: ' + esc(s.name) + '</b></button>' : ''; }
  function edit() {
    var d = ed().dow, a = D.day(d), l = D.items(d), xs = stepsOf(d), fromSes = st.edit.from === 'session';
    return '<main class="sub-page">' + topBar(fromSes ? 'session' : st.edit.from === 'home' ? 'home' : 'days', D.NAMES[d]) + undo() + '<div class="menu"><button data-e="name">Name<b>' + esc(D.title(d)) + '</b></button><button data-e="time">Time<b>' + span(d) + '</b></button></div><h2>Exercises</h2>' +
      (l.length ? '<ol class="elist">' + l.map(function (it, i) { var x = xs.filter(function (q) { return q.item === i; })[0], nm = D.label(it, a.src); return '<li><div class="er"><button class="en" data-e="item:' + i + '"><b>' + esc(nm) + '</b><small>' + esc(line(it, x)) + '</small></button><button class="ic" data-e="up:' + i + '" aria-label="Move ' + esc(nm) + ' up"' + (i ? '' : ' disabled') + '>' + UP + '</button><button class="ic" data-e="down:' + i + '" aria-label="Move ' + esc(nm) + ' down"' + (i < l.length - 1 ? '' : ' disabled') + '>' + I.down + '</button></div>' + (it.p === 'ride' || it.p === 'finisher' ? '' : softLine(D.exOf(it), 'gent:' + i)) + '</li>'; }).join('') + '</ol>' : '<p class="none">Nothing in this day yet.</p>') +
      '<button class="go" data-e="add">Add an exercise</button><h2>This day</h2><div class="menu"><button data-e="moveday">Move to another weekday</button>' + (D.free().length ? '<button data-e="copyday">Copy to another weekday</button>' : '') + '<button data-e="dropday">Take this day out</button></div>' + notes() + '</main>';
  }

  // choosing: words, muscle, equipment; what his home gym can do first
  function sel(k, first, o) { var v = st.edit[k] || ''; return '<label class="sel"><span class="sr">' + first + '</span><select data-f="' + k + '"><option value="">' + first + '</option>' + o.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === v ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>'; }
  function pick() {
    var e = ed(), rep = e.i != null && D.items(e.dow)[e.i];
    return '<main class="sub-page">' + topBar('edit', rep ? 'In place of ' + lc(D.label(rep, D.day(e.dow).src)) : 'Add an exercise') + '<label class="sr" for="find">Search</label><input id="find" data-f="q" type="search" placeholder="Search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="' + esc(e.q || '') + '"><div class="sels">' + sel('muscle', 'Any muscle', L.muscles.map(function (m) { return [m, m]; })) + sel('kit', 'Any equipment', Object.keys(L.kit).filter(function (k) { return k !== 'dumbbell' && (e.away || L.home.indexOf(k) >= 0); }).map(function (k) { return [k, k === 'none' ? 'No equipment' : L.kit[k]]; })) + '</div><div id="found">' + found() + '</div></main>';
  }
  function query(away) { var e = st.edit; return { text: e.q, muscle: e.muscle, kit: e.kit, away: away }; }
  function found() {
    var e = st.edit, l = D.find(query(e.away)), more = e.away ? 0 : D.find(query(true)).length - l.length;
    return '<p class="wk">' + n(l.length, 'exercise', 'exercises') + (e.away ? '' : ' for your home gym') + '</p><ul class="hist">' + l.map(function (x) { return '<li><button data-e="see:' + esc(x.id) + '"><b>' + esc(x.name) + '</b><small>' + esc(x.main + (x.own ? ', your own' : '. ' + D.kitWord(x))) + (x.back ? '. Loads the lower back' : '') + '</small></button></li>'; }).join('') + '</ul>' + (more ? '<button class="line flush" data-e="away">Show ' + more + ' more that need other equipment</button>' : e.away ? '<button class="line flush" data-e="home">Only my home gym</button>' : '') + '<button class="line flush" data-e="make">Make your own exercise</button>';
  }
  function see(id) {
    var x = D.ex(id), s = D.gentler(x), e = ed(), rep = e.i != null; if (!x) return;
    A.sheet(A.head(x.name) + '<p>' + esc(x.how) + '</p><ul class="past"><li><span>Muscles</span><span>' + esc([x.main].concat(x.also).join(', ')) + '</span></li><li><span>Equipment</span><span>' + esc(D.kitWord(x)) + '</span></li><li><span>Starts at</span><span>' + (x.count === 'km' ? x.lo + ' to ' + x.hi + ' minutes' : x.sets + ' × ' + x.lo + ' to ' + x.hi + (/sec/.test(x.count) ? ' seconds' : ' reps') + (x.side ? ' a ' + x.side : '')) + '</span></li></ul>' + (s ? '<p class="load">Loads the lower back.</p><button class="line flush" data-e="see:' + s.id + '">Gentler: ' + esc(s.name) + '</button>' : '') + '<div class="pe col"><button class="go" data-e="take:' + esc(id) + '">' + (rep ? 'Put it in' : 'Add to ' + D.NAMES[e.dow]) + '</button>' + (x.own ? '<button class="line" data-e="unmake:' + esc(id) + '">Take it out of my exercises</button>' : '') + '</div>', x.name);
  }
  var COUNT = [['kg', 'Weight and reps'], ['reps', 'Reps only'], ['sec', 'Seconds'], ['km', 'Minutes and km']];
  function radios(k, o) { var v = st.edit.own[k]; return '<div class="seg" role="group">' + o.map(function (x) { return '<button data-e="own:' + k + ':' + x[0] + '" aria-pressed="' + (v === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
  function own() {
    var o = st.edit.own = st.edit.own || { name: st.edit.q || '', main: st.edit.muscle || '', count: 'kg', side: '', back: '', run: '' };
    return '<main class="sub-page">' + topBar('pick', 'Your own exercise') + '<label for="ownName">Name</label><input id="ownName" data-f="own.name" maxlength="40" autocomplete="off" value="' + esc(o.name) + '"><label for="ownMain">Main muscle</label><select id="ownMain" data-f="own.main"><option value="">Choose</option>' + L.muscles.map(function (m) { return '<option' + (m === o.main ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select><h3>What do you count?</h3>' + radios('count', COUNT) + (o.count === 'km' ? '' : '<h3>One side at a time?</h3>' + radios('side', [['', 'No'], ['1', 'Yes']])) + '<h3>Is it a run?</h3>' + radios('run', [['no', 'No'], ['yes', 'Yes']]) + '<h3>Does it load the lower back?</h3>' + radios('back', [['no', 'No'], ['yes', 'Yes'], ['unsure', 'Not sure']]) + '<p class="wk">Bending forward with a weight, a bar on your back or twisting: yes. Not sure counts as yes.</p><button class="go" data-e="saveown">Keep it</button></main>';
  }

  function say(no, okay) { if (no) A.toast(no); else if (okay) A.toast(okay); return !no; }
  function weekdays(title, l, act, note) { A.sheet(A.head(title) + (note ? '<p class="ask">' + note + '</p>' : '') + '<div class="menu">' + l.map(function (d) { return '<button data-e="' + act + ':' + d + '">' + D.NAMES[d] + (D.day(d) ? '<b>' + esc(D.title(d)) + '</b>' : '') + '</button>'; }).join('') + '</div>', title); }
  function item(i) {
    var d = ed().dow, it = D.items(d)[i]; if (!it) return; var x = it.p ? normal(d, i) : step(d, i), e = D.exOf(it), nm = D.label(it, D.day(d).src), b = [], row = function (k, w, v) { b.push('<button data-e="num:' + i + ':' + k + '">' + w + '<b>' + v + '</b></button>'); }, sec = e && /sec/.test(e.count);
    if (it.p && D.isLift(it.p) && x) { row('sets', 'Sets', it.sets || x.sets.length); row('rest', 'Rest between sets', mm(x.rest)); b.push('<button data-e="mine:' + i + '">Weight and reps<b>set by the programme</b></button>'); }
    if (!it.p) { if (e.count === 'km') { row('lo', 'Minutes', it.lo); } else { row('sets', 'Sets', it.sets); row('lo', sec ? 'Seconds from' : 'Reps from', it.lo); row('hi', sec ? 'Seconds to' : 'Reps to', it.hi); if (/^kg/.test(e.count)) row('kg', e.each ? 'Weight each' : 'Weight', x && x.sets[0].kg !== '' ? f(x.sets[0].kg) + ' kg' : 'Not set'); row('rest', 'Rest between sets', it.rest ? mm(it.rest) : 'None'); } }
    A.sheet(A.head(nm) + (it.p && !D.isLift(it.p) ? '<p class="ask">The programme sets these numbers week by week. For your own, put another exercise in its place.</p>' : e && e.how ? '<p class="ask">' + esc(e.how) + '</p>' : '') + '<div class="menu">' + b.join('') + '<button data-e="swap:' + i + '">Put another in its place</button><button data-e="out:' + i + '">Take it out of ' + D.NAMES[d] + '</button></div>', nm);
  }
  function mine(i) {   // from the programme's numbers to his own: they start where the programme stands today
    var d = ed().dow, it = D.items(d)[i], x = normal(d, i), r = x && /^(\d+)(?: to (\d+))?/.exec(x.guide), w = x && x.sets.filter(function (z) { return !z.test && z.kg !== ''; })[0]; if (!x) return; var e = D.ex(D.TWIN[it.p]), lo = r ? +r[1] : e.lo; if (x.sets[0].test) { lo = e.lo; r = null; }
    return say(D.numbers(d, i, { sets: it.sets || x.sets.length, lo: lo, hi: r && r[2] ? +r[2] : Math.max(lo, e.hi), kg: w ? w.kg : '', rest: x.rest }), 'These numbers are yours now.');
  }
  function num(i, k) {
    var d = ed().dow, it = D.items(d)[i], x = it.p ? normal(d, i) : step(d, i), e = D.exOf(it), v = it.p ? (k === 'sets' ? it.sets || x.sets.length : x.rest) : k === 'kg' ? (x ? x.sets[0].kg : it.kg) : it[k], w = { sets: ['sets', 1], rest: ['seconds of rest', 15], lo: [e && e.count === 'km' ? 'minutes' : e && /sec/.test(e.count) ? 'seconds, the least' : 'reps, the least', e && e.count !== 'reps' && e.count !== 'kg' ? 5 : 1], hi: [e && /sec/.test(e.count) ? 'seconds, the most' : 'reps, the most', e && /sec/.test(e.count) ? 5 : 1], kg: [e && e.each ? 'kg each' : 'kg', 2.5] }[k];
    var sure = null, ask = function (from, note) { A.pad(D.label(it, D.day(d).src), w[0], w[1], from, keep, note); }, keep = function (n2) { var o = {}; if (String(n2) === String(v)) { A.close(); return item(i); } if (k === 'kg' && sure !== n2 && G.far(n2, v)) { sure = n2; return ask(n2, 'That is ' + f(n2 - v) + ' kg more than now. Press Keep again if it is right.'); } if (n2 === '' && k !== 'kg' || (k === 'sets' || k === 'lo' || k === 'hi') && !(n2 > 0)) { A.close(); return A.toast('Type a number first.'); } o[k] = n2; if (k === 'lo' && (e.count === 'km' || n2 > it.hi)) o.hi = n2; if (k === 'hi' && n2 < it.lo) o.lo = n2; var no = D.numbers(d, i, o); A.close(); A.render(); if (no) A.toast(no); else item(i); }; ask(v);
  }
  function timeSheet() { var a = D.day(ed().dow); A.sheet(A.head('Time') + '<div class="sub-page flat"><label for="tStart">Starts at</label><input id="tStart" type="time" value="' + a.start + '"><label for="tMin">Minutes</label><input id="tMin" type="number" inputmode="numeric" min="5" max="300" value="' + a.min + '">' + D.moved(ed().dow).map(function (t) { return '<p class="ask">On ' + t + '. Another start here counts for that day too.</p>'; }).join('') + '</div><div class="pe"><button class="go" data-e="keeptime">Keep</button></div>', 'Time'); }
  function nameSheet() { var a = D.day(ed().dow); A.sheet(A.head('Name') + '<div class="sub-page flat"><label for="dName">Name of this day</label><input id="dName" maxlength="30" autocomplete="off" value="' + esc(a.name || D.title(ed().dow)) + '"></div><div class="pe"><button class="go" data-e="keepname">Keep</button></div>', 'Name'); }

  // every press on these pages: data-e="what:which:how"
  function press(v) {
    var p = v.split(':'), a = p[0], x = p[1], e = ed(), d = e.dow, i = +x, re = function (no, okay) { A.close(); A.render(); say(no, okay); };
    if (D.bad() && !/^(back16|yes16)$/.test(a)) return A.toast(D.BAD);
    if (a === 'log') return plan(); if (a === 'undo') return re(D.undo(), 'Taken back.');
    if (a === 'day') { st.edit = { dow: i }; return A.go('edit'); }
    if (a === 'addday') return weekdays('Add a day', D.free(), 'newday');
    if (a === 'newday') { var no = D.addDay(i); if (no) return re(no); st.edit = { dow: i }; A.close(); return A.go('edit'); }
    if (a === 'back16') return A.sheet(A.head('Back to my programme') + '<p class="ask">Your days go back to the programme of 16/12/2026. Sessions you did stay as they are' + (D.bad() ? '.' : ', and so do the exercises you made. Undo brings your days back.') + '</p><div class="pe col"><button class="go" data-e="yes16">Back to my programme</button><button class="line" data-close>Keep my days</button></div>', 'Back to my programme');
    if (a === 'yes16') { st.edit = null; return re(D.programme(), 'This is the programme again.'); }
    if (a === 'name') return nameSheet(); if (a === 'keepname') return re(D.rename(d, document.getElementById('dName').value));
    if (a === 'time') return timeSheet(); if (a === 'keeptime') { var t = D.times(d, document.getElementById('tStart').value, parseFloat(document.getElementById('tMin').value)); return t ? A.toast(t) : re(''); }
    if (a === 'moveday') return weekdays('Move ' + D.NAMES[d] + ' to', D.WEEK.filter(function (q) { return q !== d; }), 'moveto', 'On a weekday that is taken, the two days change places.');
    if (a === 'moveto') { var m = D.moveDay(d, i); if (!m) e.dow = i; return re(m, D.NAMES[d] + ' is now on ' + D.NAMES[i] + '.'); }
    if (a === 'copyday') return weekdays('Copy ' + D.NAMES[d] + ' to', D.free(), 'copyto'); if (a === 'copyto') { var c = D.copyDay(d, i); if (!c) e.dow = i; return re(c, 'Copied. This is ' + D.NAMES[i] + '.'); }
    if (a === 'dropday') { var r = D.removeDay(d); if (r) return A.toast(r); st.edit = null; A.go('days'); return A.toast(D.NAMES[d] + ' is out. Undo brings it back.'); }
    if (a === 'item') return item(i); if (a === 'up') return re(D.move(d, i, -1)); if (a === 'down') return re(D.move(d, i, 1));
    if (a === 'out') return re(D.remove(d, i), 'Taken out. Undo brings it back.');
    if (a === 'num') return num(i, p[2]);
    if (a === 'mine') { if (p[2]) { if (mine(i)) { A.render(); item(i); } return; } return A.sheet(A.head('Your own numbers') + '<p class="ask">The programme raises this lift by itself from what you log. With your own weight and reps it stays at what you set, until you change it.</p><div class="pe col"><button class="go" data-e="mine:' + i + ':yes">Set my own</button><button class="line" data-close>Leave it to the programme</button></div>', 'Your own numbers'); }
    if (a === 'add' || a === 'swap') { var it = a === 'swap' && D.items(d)[i], g = it && D.exOf(it); e.i = it ? i : null; e.q = ''; e.kit = ''; e.muscle = g ? g.main : ''; A.close(); A.go('pick'); return; }
    if (a === 'gent') { e.i = i; return see(D.exOf(D.items(d)[i]).back); } if (a === 'see') return see(x);
    if (a === 'away' || a === 'home') { e.away = a === 'away'; return A.render(); }
    if (a === 'take') { var o = D.ex(x), bad = e.i != null ? D.replace(d, e.i, x) : D.add(d, x); if (bad) return A.toast(bad); A.close(); A.go('edit'); return A.toast(o.name + (e.i != null ? ' is in.' : ' is added.')); }
    if (a === 'unmake') return re(D.dropOwn(x), 'Taken out of your exercises.');
    if (a === 'make') { e.own = null; return A.go('own'); }
    if (a === 'own') { e.own[x] = p[2]; return A.render(); }
    if (a === 'saveown') { var w = e.own; if (!w.name.trim()) return A.toast('Give it a name first.'); if (!w.main) return A.toast('Choose the main muscle.'); if (!w.run) return A.toast('Say if it is a run.'); if (!w.back) return A.toast('Say if it loads the lower back.'); var q = D.addOwn(w); if (q.bad) return A.toast(q.bad); e.own = null; e.q = ''; e.muscle = ''; e.kit = ''; A.go('pick'); return see(q.id); }
  }
  function input(el) { var k = el.dataset.f, e = ed(); if (/^own\./.test(k)) { e.own[k.slice(4)] = el.value; return; } e[k] = el.value; var o = document.getElementById('found'); if (o) o.innerHTML = found(); }
  document.addEventListener('input', function (ev) { if (ev.target.dataset && ev.target.dataset.f) input(ev.target); });
  document.addEventListener('change', function (ev) { if (ev.target.dataset && ev.target.dataset.f) { input(ev.target); A.keep(); } });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.id === 'find') ev.target.blur(); });

  window.GX = { v: 25, start: function (api) { A = api; }, press: press, pages: { days: days, edit: edit, pick: pick, own: own }, open: function (dow, from) { st.edit = { dow: dow, from: from }; } };
})();
