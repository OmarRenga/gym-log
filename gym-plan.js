'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Training = factory();
})(this, function () {
  'use strict';
  var DEFAULT = { name: 'Training', start: '16:00', end: '17:15', days: [1, 3, 4, 5], held: false, since: '2026-12-16', passed: true, weekOne: '2026-12-21', link: 'https://omarrenga.github.io/gym-log/gym-session.html' };
  var MOVES = { '2026-12-30': ['16:30', '17:45'], '2027-01-04': ['16:30', '17:45'] };
  var RUN_NOTE = '', FOOT_NOTE = '', SPRINT_NOTE = 'Sprints in running shoes for this programme', PAIN_NOTE = 'Running shoes until a full week with no foot, calf or Achilles pain';
  var WAITING_TEXT = 'Sessions start when you pass the programme', ASK_HREF = '#/home?show=for&agents=chief';
  var WARN_MIN = 15 * 60 + 45;
  var DAYNUM = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
  function mins(s) { var p = String(s).split(':'); return +p[0] * 60 + +p[1]; }
  function pad(n) { return ('0' + n).slice(-2); }
  function dow(date) { return new Date(date + 'T12:00:00').getDay(); }
  function isSpan(t) { return Array.isArray(t) && /^([01]?\d|2[0-3]):[0-5]\d$/.test(t[0]) && /^([01]?\d|2[0-3]):[0-5]\d$/.test(t[1]) && mins(t[1]) > mins(t[0]); }
  function hm(m) { return pad(m / 60 | 0) + ':' + pad(m % 60); }
  function week(doc) {
    var d = { times: {}, titles: {} };
    d.days = (Array.isArray(doc.days) ? doc.days : DEFAULT.days).map(function (x) { return typeof x === 'string' ? DAYNUM[x.toLowerCase()] : +x; }).filter(function (x) { return x >= 0 && x <= 6; });
    if (!d.days.length) d.days = DEFAULT.days.slice();
    var own = isSpan([doc.start || DEFAULT.start, doc.end || DEFAULT.end]); d.start = own ? doc.start || DEFAULT.start : DEFAULT.start; d.end = own ? doc.end || DEFAULT.end : DEFAULT.end;
    for (var k = 0; k < 7; k++) { if (doc.times && isSpan(doc.times[k])) d.times[k] = [doc.times[k][0], doc.times[k][1]]; if (doc.titles && typeof doc.titles[k] === 'string' && doc.titles[k]) d.titles[k] = doc.titles[k]; }
    return d;
  }
  function norm(doc) {
    if (doc && doc.normed) return doc; var d = {}; doc = doc && typeof doc === 'object' ? doc : {};
    Object.defineProperty(d, 'normed', { value: true }); Object.keys(DEFAULT).forEach(function (k) { d[k] = doc[k] != null && doc[k] !== '' ? doc[k] : DEFAULT[k]; });
    var w = week(doc); Object.keys(w).forEach(function (k) { d[k] = w[k]; });
    d.past = (Array.isArray(doc.past) ? doc.past : []).filter(function (p) { return p && /^\d{4}-\d{2}-\d{2}$/.test(p.until || ''); }).sort(function (a, b) { return a.until < b.until ? -1 : 1; });
    d.moves = doc.moves && typeof doc.moves === 'object' ? doc.moves : null;
    d.held = false;
    d.passed = doc.passed == null || doc.passed === '' ? DEFAULT.passed : (doc.passed === true || doc.passed === 'true');
    d.weekOne = /^\d{4}-\d{2}-\d{2}$/.test(doc.weekOne || '') ? doc.weekOne : (d.passed ? DEFAULT.weekOne : '');
    return d;
  }
  function weekOn(d, date) { for (var i = 0; i < d.past.length; i++) if (date <= d.past[i].until) return week(d.past[i]); return d; }
  function timesOn(doc, date) {
    var d = norm(doc), w = weekOn(d, date), t = w.times[dow(date)] || [w.start, w.end], a = mins(t[0]), z = mins(t[1]), one = d.moves && d.moves[date], m = MOVES[date];
    if (isSpan(one)) { a = mins(one[0]); z = mins(one[1]); } else if (isSpan(m) && a === mins(DEFAULT.start)) { z = Math.min(mins(m[0]) + z - a, 1439); a = mins(m[0]); } return { start: hm(a), end: hm(z) };
  }
  function titleOn(doc, date) { return weekOn(norm(doc), date).titles[dow(date)] || ''; }
  function isDay(doc, date) { return weekOn(norm(doc), date).days.indexOf(dow(date)) >= 0; }
  function spanOf(doc, date) { if (!isDay(doc, date)) return null; var t = timesOn(doc, date); return [mins(t.start), mins(t.end)]; }
  function blockOf(doc, date) {
    if (!isDay(doc, date)) return null; var d = norm(doc), t = timesOn(d, date);
    return { id: 'training-' + date, front: 'training', frontName: d.name, action: d.name, date: date, start: t.start, end: t.end, standing: true, note: d.passed ? '' : WAITING_TEXT };
  }
  function dayOf(d, k) { return d.days.indexOf(+k) < 0 ? null : (d.times[k] || [d.start, d.end]).concat([d.titles[k] || '']); }
  function withChange(doc, set, at, now) {
    doc = doc && typeof doc === 'object' ? doc : {}; now = now || new Date(); at = at || now;
    var out = {}, was = {}, keys = ['days', 'times', 'titles', 'start', 'end'], today = isoOf(now), k; for (k in doc) out[k] = doc[k]; for (k in set) out[k] = set[k]; out.setAt = doc.setAt > at.toISOString() ? doc.setAt : at.toISOString();
    if (JSON.stringify(week(doc)) === JSON.stringify(week(out))) return out;
    var a = week(doc), b = week(out), stamps = {}; for (k = 0; k < 7; k++) { stamps[k] = (doc.dayAt && doc.dayAt[k]) || (!doc.dayAt && doc.setAt) || ''; if (JSON.stringify(dayOf(a, k)) !== JSON.stringify(dayOf(b, k))) stamps[k] = at.toISOString(); if (!stamps[k]) delete stamps[k]; } out.dayAt = stamps;
    keys.forEach(function (q) { if (doc[q] != null) was[q] = doc[q]; });
    var past = (Array.isArray(doc.past) ? doc.past : []).filter(function (p) { return p && p.until; }), fresh = {}; for (k in out) if (k !== 'past') fresh[k] = out[k];
    var td = dow(today), touched = JSON.stringify(dayOf(a, td)) !== JSON.stringify(dayOf(b, td)); if (!touched && past.length && past[past.length - 1].until === today) return out;
    var follows = !touched || [spanOf(doc, today), spanOf(fresh, today)].every(function (s) { return !s || at < new Date(today + 'T' + hm(s[0]) + ':00'); }), until = follows ? addDays(today, -1) : today, last = past[past.length - 1];
    if (follows && last && last.until === today) { past = past.slice(0, -1); if (!past.length || past[past.length - 1].until < until) past.push(Object.assign({}, last, { until: until })); }
    else if (!last || last.until < until) past = past.concat([Object.assign(was, { until: until })]);
    out.past = past.slice(-200); return out;
  }
  function usual(doc, short) {
    var d = norm(doc), names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], by = {}, keys = [];
    d.days.slice().sort(function (a, b) { return a - b; }).forEach(function (n) { var t = d.times[n] || [d.start, d.end], k = hm(mins(t[0])) + ' to ' + hm(mins(t[1])); if (!by[k]) { by[k] = []; keys.push(k); } by[k].push(short ? names[n].slice(0, 3) : names[n]); });
    return short && keys.length === 1 ? keys[0] : keys.sort().map(function (k) { return k + (short ? ' ' : ' on ') + by[k].join(', '); }).join('; ');
  }
  function holdWindow(doc, date, minutes) { var s = spanOf(doc, date); return !!s && minutes >= Math.min(WARN_MIN + (s[0] - mins(DEFAULT.start)), s[0]) && minutes < s[1]; }
  function parseProgramme(text) {
    var out = { days: {}, tests: [] }, t = String(text || '');
    t.split(/\r?\n/).forEach(function (l) {
      var c = l.split('|').map(function (x) { return x.trim(); });
      if (c.length >= 6 && /^Day \d+$/i.test(c[1]) && DAYNUM[c[2].toLowerCase()] != null) out.days[DAYNUM[c[2].toLowerCase()]] = { day: c[1], lead: c[3], addon: c[4], total: c[5] };
    });
    var sec = t.split(/^## 6\./m)[1]; if (sec) sec = sec.split(/^## 7\./m)[0];
    (sec || '').split(/\r?\n/).forEach(function (l) { var c = l.split('|').map(function (x) { return x.trim(); }); if (c.length >= 5 && /^\d+[a-z]?$/.test(c[1]) && c[2]) out.tests.push(c[2]); });
    out.plan = parsePlan(t);
    return Object.keys(out.days).length ? out : null;
  }
  var ABBR = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5 };
  function cells(l) { return l.split('|').map(function (x) { return x.trim(); }); }
  function between(t, a, b) { var i = t.indexOf(a); if (i < 0) return ''; var r = t.slice(i + a.length), j = b ? r.indexOf(b) : -1; return j >= 0 ? r.slice(0, j) : r; }
  function lowFirst(x) { return String(x || '').replace(/^./, function (c) { return c.toLowerCase(); }); }
  function parsePlan(t) {
    var plan = { types: {}, lifts: {}, ride: {}, swap: {}, minimum: {}, tests: {}, testNames: [] };
    between(t, '### 13.1', '### 13.2').split(/\r?\n/).forEach(function (l) { var c = cells(l); if (c.length >= 5 && /^(Test|Normal|Lighter)$/.test(c[2])) c[1].split(/[ ,]+/).forEach(function (w) { if (+w) plan.types[+w] = { type: c[2].toLowerCase(), left: c[3] }; }); });
    between(t, '### 13.2', '### 13.3').split(/\r?\n/).forEach(function (l) { var c = cells(l), d = ABBR[(c[1] || '').toLowerCase()]; if (c.length >= 7 && d) (plan.lifts[d] = plan.lifts[d] || []).push({ name: c[2], sets: +c[3] || 1, lighter: +c[4] || 1, reps: c[5] }); });
    between(t, '### 13.4', '\n### 13.5').split(/\r?\n/).forEach(function (l) { var c = cells(l); if (c.length >= 5 && /^\d+$/.test(c[1])) plan.ride[+c[1]] = { wed: c[2], fri: c[3] }; });
    between(t, 'Flare-up versions', '**When to stop').split(/\r?\n/).forEach(function (l) {
      var c = cells(l); if (c.length < 5 || /^(Day|:?-+:?)$/.test(c[1])) return;
      var ds = []; if (/ to /.test(c[1])) ds = [1, 2, 3, 4, 5]; else c[1].split(/[ ,]+/).forEach(function (a) { if (ABBR[a.toLowerCase()]) ds.push(ABBR[a.toLowerCase()]); });
      ds.forEach(function (d) {
        var sw = c[3].split(' Friday: '), t = d === 5 && sw[1] ? sw[1] : sw[0];
        if (/^No change/i.test(t)) return;
        (plan.swap[d] = plan.swap[d] || []).push(t.replace(/^./, function (x) { return x.toUpperCase(); }).replace(/\.$/, '') + ' instead of ' + lowFirst(c[2]));
      });
    });
    between(t, '## 8.', '## 9.').split(/\r?\n/).forEach(function (l) {
      var m = /^- \*\*([^*]+?):\*\*\s*(.+)$/.exec(l.trim()); if (!m) return;
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].forEach(function (n, i) { if (m[1].indexOf(n) >= 0) plan.minimum[i + 1] = m[2].replace(/\s*Done( \([^)]*\))?\.?$/, '').trim(); });
    });
    between(t, '## 6.', '## 7.').split(/\r?\n/).forEach(function (l) {
      var c = cells(l); if (c.length >= 5 && /^\d+[a-z]?$/.test(c[1]) && c[2]) { plan.testNames.push(c[2]); var at = 1e9, dd = 0; [['Monday', 1], ['Wednesday', 3], ['Thursday', 4], ['Friday', 5]].forEach(function (x) { var i = (c[4] || '').indexOf(x[0]); if (i >= 0 && i < at) { at = i; dd = x[1]; } }); if (dd) (plan.tests[dd] = plan.tests[dd] || []).push(c[2]); }
    });
    var r13 = between(t, '### 13.6', '\n### 13.7'), run = { steps: {}, weeks: {}, verified: !/not yet verified/i.test(r13.split(/\r?\n/)[0] || ''), footVerified: !/Footwear rules[^\n]*not yet verified/i.test(r13) };
    r13.split(/\r?\n/).forEach(function (l) {
      var c = cells(l), m = /^([ES]\d)\b/.exec(c[1] || ''); if (m && c.length >= 6 && /^\d+$/.test(c[2])) run.steps[m[1]] = { runs: +c[2], dist: c[3], effort: c[4], rest: c[5], buildup: /^S[3-6]$/.test(m[1]) };
      if (/^If all goes to plan/i.test(l.trim())) l.replace(/\b(\d+) ([ES]\d)\b/g, function (x, w, st) { run.weeks[+w] = st; return x; });
    });
    if (Object.keys(run.steps).length && Object.keys(run.weeks).length) plan.run = run;
    return Object.keys(plan.lifts).length ? plan : null;
  }
  function isoOf(x) { return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); }
  function addDays(date, n) { var x = new Date(date + 'T12:00:00'); x.setDate(x.getDate() + n); return isoOf(x); }
  function mondayOf(date) { return addDays(date, -((dow(date) + 6) % 7)); }
  function weekOf(doc, date) {
    var d = norm(doc); if (!d.weekOne) return 0; var n = Math.round((Date.parse(mondayOf(date) + 'T12:00:00Z') - Date.parse(mondayOf(d.weekOne) + 'T12:00:00Z')) / 6048e5) + 1;
    return n < 1 ? 0 : n;
  }
  var AGAIN = 'Weeks 10 to 13 again, until you have a new programme.';
  function planWeek(w) { return w > 13 ? 10 + (w - 10) % 4 : w; }
  function linkFor(doc, date) { var d = norm(doc), w = weekOf(doc, date); return d.link + '?d=' + date + (w ? '&w=' + w : ''); }
  var CARDIO = /bike|ride|interval/i;
  function sessionOf(doc, prog, date) {
    var n = dow(date), pl = prog && prog.plan, day = prog && prog.days && prog.days[n]; if (!pl || !day) return null;
    var w = weekOf(doc, date), pw = planWeek(w), ty = (pl.types[pw] || {}).type || 'normal', rd = pl.ride[pw] || {}, lighter = ty === 'lighter';
    var run = null, st = pl.run && n === 1 && pl.run.steps[pl.run.weeks[pw]];
    if (st) run = { step: pl.run.weeks[pw], runs: st.runs, dist: st.dist, effort: st.effort, rest: st.rest, buildup: st.buildup, easy: ty !== 'normal' || /^E/.test(pl.run.weeks[pw]), verified: pl.run.verified, note: pl.run.verified ? '' : RUN_NOTE, footNote: pl.run.footVerified ? '' : FOOT_NOTE };
    var lifts = (pl.lifts[n] || []).filter(function (x) { return !(n === 1 && pl.run) || !/^Running block/i.test(x.name); }).map(function (x) {
      var cardio = CARDIO.test(x.name), reps = x.reps;
      if (cardio && /^Minutes from/i.test(reps)) reps = rd.wed || reps; else if (cardio && /^Structure from/i.test(reps)) reps = rd.fri || reps;
      return { name: cardio && /interval/i.test(x.name) ? (/test/i.test(reps) ? '20-minute ride test' : 'Bike intervals') : x.name, sets: cardio ? 1 : (lighter ? x.lighter : x.sets), reps: cardio && /^ride test$/i.test(reps) ? 'see the test below' : reps, cardio: cardio };
    });
    return { date: date, dow: n, week: w, type: ty, run: run, runNote: n === 1 && pl.run && !pl.run.verified ? RUN_NOTE : '', day: day.day, title: plain(day.lead).replace(/\s*\(.*$/, '').split(':')[0], lifts: lifts, swap: (pl.swap[n] || []).join('; '), minimum: pl.minimum[n] || '', tests: ty === 'test' ? (pl.tests[n] || []) : [] };
  }
  var SHOES = ['shoes', 'barefoot shoes', 'barefoot'];
  function footwearRule(history, date, r) {
    var n = r ? +r.runs || 0 : 0;
    if (!r || r.buildup || /^30/.test(r.dist || '')) return { level: 0, cap: 0, locked: true, why: SPRINT_NOTE };
    var past = (history || []).filter(function (h) { return h && h.date < date && h.runs && (h.runs.shoes || []).some(function (x) { return x && x !== 'shoes'; }); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; }), last = past[past.length - 1], level = 1;
    if (last) {
      var gap = Math.round((Date.parse(date + 'T12:00:00Z') - Date.parse(last.date + 'T12:00:00Z')) / 864e5);
      if (gap >= 14) level = 1;
      else if (last.runs.pain !== 'no') return { level: 0, cap: 0, locked: true, why: PAIN_NOTE };
      else level = Math.min((+last.runs.level || 1) + 1, 3);
    }
    return { level: level, cap: level === 1 ? Math.min(2, n) : level === 2 ? Math.ceil(n / 2) : n, locked: false, why: '' };
  }
  function runText(r) { return 'Runs first, before the squat: ' + r.runs + ' x ' + r.dist + ' at ' + r.effort + ', rest ' + r.rest.toLowerCase() + (r.buildup ? ', after 2 build-up runs of 60 m (60%, then 80%)' : '') + (r.easy ? ' (easy runs only, never sprints)' : '') + '.'; }
  function liftText(x) { return x.cardio ? x.name + ': ' + x.reps : x.name + ' ' + x.sets + ' x ' + x.reps; }
  function entryOf(doc, prog, date) {
    var own = titleOn(doc, date); if (own) return { summary: norm(doc).name + ': ' + own, description: 'Your own day, set on the phone.\nRecord it here: ' + linkFor(doc, date), session: null };
    var s = sessionOf(doc, prog, date); if (!s) return isDay(doc, date) ? { summary: norm(doc).name, description: 'A day the programme has no list for.\nRecord it here: ' + linkFor(doc, date), session: null } : null;
    var lines = [(s.week ? 'Week ' + s.week + (s.type === 'test' ? ' (test week)' : s.type === 'lighter' ? ' (lighter week)' : '') + ', ' : '') + s.day + ': ' + s.title + '.', s.lifts.map(liftText).join('; ') + '.'];
    if (s.run) lines.splice(1, 0, runText(s.run) + (s.run.note ? ' (' + s.run.note.toLowerCase() + ')' : ''));
    if (s.week > 13) lines.splice(1, 0, AGAIN);
    if (s.tests.length) lines.push('Test week, write down: ' + s.tests.join('; ') + '.');
    if (s.swap) lines.push('Sore back (3 out of 10), swap: ' + s.swap + '.');
    if (s.minimum) lines.push('20-minute minimum: ' + s.minimum.replace(/\.$/, '') + '. It still counts.');
    lines.push('Record it here: ' + linkFor(doc, date));
    return { summary: norm(doc).name + ': ' + s.title, description: lines.join('\n'), session: s };
  }
  function entryDates(doc, prog, today, days) {
    var d = norm(doc), out = []; if (!d.passed || d.held || !d.weekOne || !prog || !prog.plan) return out;
    for (var i = 0; i < (days || 28); i++) { var x = addDays(today, i); if (x >= d.weekOne && isDay(d, x)) out.push(x); }
    return out;
  }
  function plain(s) { return String(s || '').replace(/\s*\(about [^)]*\)/g, '').replace(/\s*,\s*$/, ''); }
  function lineFor(doc, prog, date) {
    var d = norm(doc), own = titleOn(d, date), p = !own && prog && prog.days && prog.days[dow(date)], at = 'Training at ' + timesOn(d, date).start;
    if (!d.passed) return at + '. ' + WAITING_TEXT + '.';
    if (own) return at + '. ' + own.replace(/[.\s]*$/, '') + '.';
    if (!p) return at;
    return at + '. ' + plain(p.lead) + ', then ' + plain(p.addon).replace(/^./, function (c) { return c.toLowerCase(); }) + '.';
  }
  function active(doc, prog, date, minutes) {
    if (!holdWindow(doc, date, minutes)) return false;
    return true;
  }
  function e1rm(kg, reps) { kg = +kg; reps = +reps; return kg > 0 && reps > 0 && reps <= 10 ? Math.round(kg * (1 + reps / 30) * 2) / 2 : 0; }
  var LIFTS = [
    { id: 'squat', name: 'Back squat', test: function (n) { return /squat/i.test(n) && !/split|goblet|jump|bulgarian/i.test(n); } },
    { id: 'bench', name: 'Bench press', test: function (n) { return /^bench/i.test(n.trim()); } },
    { id: 'rdl', name: 'Romanian deadlift', test: function (n) { return /deadlift/i.test(n); } },
    { id: 'incline', name: 'Incline bench press', test: function (n) { return /incline/i.test(n); } },
    { id: 'pullup', name: 'Pull-ups (best reps)', reps: true, test: function (n) { return /pull-?ups?/i.test(n.trim()); } }
  ];
  function monthOf(date) { return String(date).slice(0, 7); }
  function addMonths(m, n) { var y = +m.slice(0, 4), k = +m.slice(5, 7) - 1 + n; y += Math.floor(k / 12); k = ((k % 12) + 12) % 12; return y + '-' + pad(k + 1); }
  function isTestRide(s, c) { return /20[- ]?min(ute)?s? ride/i.test([s.day, s.test, s.name, c.type, c.name].join(' ')) || (/cycl|ride|bike/i.test(c.type || '') && +c.min >= 19 && +c.min <= 22 && +c.km > 0); }
  function month(sessions, m) {
    var lifts = {}, ride = null, minutes = 0, rides = 0;
    (sessions || []).forEach(function (s) {
      if (s.record || monthOf(s.date) !== m) return;
      (s.exercises || []).forEach(function (e) {
        LIFTS.forEach(function (L) {
          if (!L.test(String(e.name || ''))) return;
          (e.sets || []).forEach(function (x) {
            if (x.warm) return;
            var v = L.reps ? (+x.reps > 0 ? +x.reps : 0) : e1rm(x.kg, x.reps);
            if (v > ((lifts[L.id] || {}).v || 0)) lifts[L.id] = { v: v, kg: x.kg, reps: x.reps, date: s.date };
          });
        });
      });
      (s.cardio || []).forEach(function (c) {
        if (+c.min > 0) minutes += +c.min;
        if (isTestRide(s, c) && +c.km > 0) { rides++; if (!ride || +c.km > ride.km) ride = { km: +c.km, hr: +c.hr || null, min: +c.min || null, date: s.date }; }
      });
    });
    return { month: m, lifts: lifts, ride: ride, rides: rides, minutes: Math.round(minutes) };
  }
  function trend(cur, prev) {
    if (!(cur > 0) || !(prev > 0)) return { dir: 'none', pct: 0 };
    var pct = (cur - prev) / prev * 100;
    return { dir: Math.abs(pct) < 1 ? 'flat' : pct > 0 ? 'up' : 'down', pct: Math.round(pct * 10) / 10 };
  }
  function compare(sessions, today) {
    var m1 = monthOf(today), m0 = addMonths(m1, -1), a = month(sessions, m1), b = month(sessions, m0), rows = [];
    LIFTS.forEach(function (L) { var c = a.lifts[L.id], p = b.lifts[L.id]; rows.push({ kind: 'strength', id: L.id, name: L.name, unit: L.reps ? 'reps' : 'kg', cur: c || null, prev: p || null, t: trend(c && c.v, p && p.v) }); });
    rows.push({ kind: 'cardio', id: 'ride', name: '20-minute ride (km)', unit: 'km', cur: a.ride, prev: b.ride, t: trend(a.ride && a.ride.km, b.ride && b.ride.km) });
    rows.push({ kind: 'cardio', id: 'minutes', name: 'Cardio minutes in the month', unit: 'min', cur: a.minutes ? { v: a.minutes } : null, prev: b.minutes ? { v: b.minutes } : null, t: trend(a.minutes, b.minutes) });
    return { month: m1, prevMonth: m0, rows: rows };
  }
  function planDays(doc, prog) { return norm(doc).days; }
  function consistency(sessions, doc, prog, today) {
    var d = norm(doc), pd = planDays(doc, prog), done = {};
    (sessions || []).forEach(function (s) { if (s.record) return; if (s.kept || (s.exercises || []).length || (s.cardio || []).some(function (c) { return +c.min >= 20; })) done[s.date] = 1; });
    var weeks = {}, months = {};
    function add(map, key, planned, ok) { var o = map[key] || (map[key] = { key: key, planned: 0, done: 0 }); o.planned += planned; o.done += ok; }
    function weekKey(date) { var x = new Date(date + 'T12:00:00'); x.setDate(x.getDate() - x.getDay()); return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); }
    for (var x = new Date(d.since + 'T12:00:00'), end = new Date(today + 'T12:00:00'); x <= end; x.setDate(x.getDate() + 1)) {
      var date = x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()), isPlan = isDay(d, date), ok = done[date] ? 1 : 0;
      if (!isPlan && !ok) continue; if (date === today && !ok) continue;
      var pl = isPlan ? 1 : 0; add(weeks, weekKey(date), pl, ok && isPlan ? 1 : 0); add(months, monthOf(date), pl, ok && isPlan ? 1 : 0);
    }
    var byKey = function (o) { return Object.keys(o).sort().map(function (k) { return o[k]; }); };
    return { weeks: byKey(weeks).slice(-8), months: byKey(months).slice(-4), planDays: pd };
  }
  return { RUN_NOTE: RUN_NOTE, FOOT_NOTE: FOOT_NOTE, SPRINT_NOTE: SPRINT_NOTE, PAIN_NOTE: PAIN_NOTE, footwearRule: footwearRule, SHOES: SHOES, WAITING_TEXT: WAITING_TEXT, ASK_HREF: ASK_HREF, DEFAULT: DEFAULT, WARN_MIN: WARN_MIN, norm: norm, isDay: isDay, spanOf: spanOf, MOVES: MOVES, timesOn: timesOn, week: week, dayOf: dayOf, titleOn: titleOn, usual: usual, withChange: withChange, isSpan: isSpan, planWeek: planWeek, AGAIN: AGAIN, blockOf: blockOf, holdWindow: holdWindow, parseProgramme: parseProgramme, lineFor: lineFor, active: active,
    parsePlan: parsePlan, weekOf: weekOf, linkFor: linkFor, sessionOf: sessionOf, runText: runText, entryOf: entryOf, entryDates: entryDates, mondayOf: mondayOf, addDays: addDays,
    e1rm: e1rm, isTestRide: isTestRide, LIFTS: LIFTS, month: month, trend: trend, compare: compare, consistency: consistency, addMonths: addMonths, dayNum: DAYNUM };
});

window.GYM_PLAN = {"days":{"1":{"day":"Day 1","lead":"Lift A: squat, bench press, pull, hip thrust, core (about 40 min)","addon":"Running block first, 10 to 20 min (running, added 17/12/2026)","total":"60 to 72 min"},"3":{"day":"Day 2","lead":"Easy ride (30 to 40 min)","addon":"Strength block, about 10 min","total":"55 to 65 min"},"4":{"day":"Day 3","lead":"Lift B: hinge, incline press, cable pull, split squat, core (about 40 min)","addon":"Easy bike finisher, 10 min","total":"60 to 70 min"},"5":{"day":"Day 4","lead":"Bike intervals (about 40 min)","addon":"Strength block, about 10 min","total":"55 to 65 min"}},"plan":{"types":{"1":{"type":"test","left":"4"},"2":{"type":"normal","left":"3"},"3":{"type":"normal","left":"2"},"4":{"type":"lighter","left":"4"},"5":{"type":"test","left":"2"},"6":{"type":"normal","left":"2"},"7":{"type":"normal","left":"2"},"8":{"type":"lighter","left":"4"},"9":{"type":"test","left":"2"},"10":{"type":"normal","left":"2"},"11":{"type":"normal","left":"2"},"12":{"type":"lighter","left":"4"},"13":{"type":"test","left":"2"}},"lifts":{"1":[{"name":"Running block (first, before the squat)","sets":1,"lighter":1,"reps":"Distance, effort and rest from 13.6"},{"name":"Back squat","sets":3,"lighter":2,"reps":"6 to 10"},{"name":"Bench press","sets":3,"lighter":2,"reps":"6 to 10"},{"name":"Pull-up (or bar row)","sets":3,"lighter":2,"reps":"5 to 10"},{"name":"Hip thrust","sets":3,"lighter":2,"reps":"8 to 12"},{"name":"Dead bug","sets":2,"lighter":1,"reps":"8 to 12 per side"},{"name":"Side plank","sets":2,"lighter":1,"reps":"30 to 45 seconds per side"}],"3":[{"name":"Easy ride","sets":1,"lighter":1,"reps":"Minutes from 13.4"},{"name":"Bench press (block)","sets":2,"lighter":1,"reps":"8 to 10"},{"name":"Floor glute bridge (body weight)","sets":2,"lighter":1,"reps":"12 to 15"},{"name":"Side plank","sets":2,"lighter":1,"reps":"30 to 45 seconds per side"}],"4":[{"name":"Romanian deadlift from the rack","sets":3,"lighter":2,"reps":"6 to 10"},{"name":"Incline dumbbell press","sets":3,"lighter":2,"reps":"6 to 15"},{"name":"Cable lat pulldown (or cable row)","sets":3,"lighter":2,"reps":"8 to 12"},{"name":"Rear-foot-elevated split squat, slam ball or dumbbell","sets":3,"lighter":2,"reps":"8 to 15 per leg"},{"name":"Dead bug","sets":2,"lighter":1,"reps":"8 to 12 per side"},{"name":"One-kettlebell carry","sets":2,"lighter":1,"reps":"30 to 45 seconds per side"},{"name":"Easy bike finisher","sets":1,"lighter":1,"reps":"10 minutes at 125 to 145 beats a minute"}],"5":[{"name":"Bike intervals or test","sets":1,"lighter":1,"reps":"Structure from 13.4"},{"name":"Cable lat pulldown (block)","sets":2,"lighter":1,"reps":"8 to 12"},{"name":"Goblet split squat, slam ball or dumbbell","sets":2,"lighter":1,"reps":"8 to 15 per leg"},{"name":"Dead bug","sets":2,"lighter":1,"reps":"8 to 12 per side"}]},"ride":{"1":{"wed":"30 min","fri":"Ride test"},"2":{"wed":"35 min","fri":"4 hard efforts of 1 min, 3 min easy between"},"3":{"wed":"40 min","fri":"5 of 1 min, 3 min easy"},"4":{"wed":"25 min","fri":"30 min easy spin, no hard efforts"},"5":{"wed":"40 min","fri":"Ride test"},"6":{"wed":"40 min","fri":"4 of 2 min, 3 min easy"},"7":{"wed":"40 min","fri":"5 of 2 min, 3 min easy"},"8":{"wed":"25 min","fri":"30 min easy spin"},"9":{"wed":"40 min","fri":"Ride test"},"10":{"wed":"40 min","fri":"4 of 3 min, 3 min easy"},"11":{"wed":"40 min","fri":"5 of 3 min, 3 min easy"},"12":{"wed":"25 min","fri":"30 min easy spin"},"13":{"wed":"40 min","fri":"Ride test"}},"swap":{"1":["Goblet squat to the bench (20 kg bell held at the chest), 3 x 8 to 12 instead of back squat","Floor glute bridge 3 x 12 (Monday) or 2 x 12 (Wednesday); add a single-leg bridge if easy instead of hip thrust, glute bridge","No running on a score of 3 or more: 10 minutes easy bike instead, 125 to 145 beats a minute instead of running block (running, added 17/12/2026)","Handlebar higher or sit more upright instead of bike"],"2":["Handlebar higher or sit more upright instead of bike"],"3":["Floor glute bridge 3 x 12 (Monday) or 2 x 12 (Wednesday); add a single-leg bridge if easy instead of hip thrust, glute bridge","Handlebar higher or sit more upright instead of bike"],"4":["Cable pull-through (rope, low pulley), 3 x 10 to 12, feel it in the glutes instead of romanian deadlift","Goblet split squat with the back foot lower, or step-ups on a low bench instead of split squat","Skip; do 2 x 20 seconds side plank instead of kettlebell carry","Handlebar higher or sit more upright instead of bike"],"5":["Goblet split squat with the back foot lower, or step-ups on a low bench instead of split squat","Replace hard efforts with an easy ride instead of bike"]},"minimum":{"1":"2 minutes bike warm-up; bird-dog and dead bug 1 set each; then the first two lifts of the day, 2 sets each at your usual weight, 2 reps left.","3":"20 minutes easy ride (or brisk walk), warm-up included.","4":"2 minutes bike warm-up; bird-dog and dead bug 1 set each; then the first two lifts of the day, 2 sets each at your usual weight, 2 reps left.","5":"5 minutes easy, 3 hard efforts of 1 minute with 2 minutes easy between, 5 minutes easy."},"tests":{"1":["Squat 5-rep best (kg)","Bench press 5-rep best (kg)"],"4":["Strict pull-ups (reps), or bar rows if you have no bar"],"5":["20-minute ride: distance (km)","20-minute ride: average heart rate (bpm)"]},"testNames":["Squat 5-rep best (kg)","Bench press 5-rep best (kg)","Strict pull-ups (reps), or bar rows if you have no bar","20-minute ride: distance (km)","20-minute ride: average heart rate (bpm)"],"run":{"steps":{"E1":{"runs":4,"dist":"60 m","effort":"60%","rest":"Walk back","buildup":false},"E2":{"runs":4,"dist":"60 m","effort":"75%","rest":"Walk back","buildup":false},"S1":{"runs":5,"dist":"60 m","effort":"70%","rest":"Walk back","buildup":false},"S2":{"runs":6,"dist":"60 m","effort":"75 to 80%","rest":"Walk back","buildup":false},"S3":{"runs":4,"dist":"30 m","effort":"90%","rest":"2 min","buildup":true},"S4":{"runs":5,"dist":"30 m","effort":"90 to 95%","rest":"2 min","buildup":true},"S5":{"runs":5,"dist":"30 m","effort":"90 to 95%","rest":"2 min","buildup":true},"S6":{"runs":6,"dist":"30 m","effort":"90 to 95%","rest":"2 min","buildup":true}},"weeks":{"1":"E1","2":"S1","3":"S2","4":"E2","5":"E2","6":"S3","7":"S4","8":"E2","9":"E2","10":"S5","11":"S6","12":"E2","13":"E2"},"verified":true,"footVerified":false}}};
