/* The pre-fill: every number of a session arrives filled, worked out from the programme (section 13, 13.2 to 13.6) and what was saved last time (18/12/2026).
   One copy, used by the session page (in the browser) and by the tests (in Node). No judgement: where the programme does not give a number, the field is
   left blank and says so on the page (the "gaps" list), or a plain rule from section 13 is followed and named in the "why" line of the card.
   fill.build(T, P, history, date, opts) -> { s, week, type, practice, left, items, cardio, run, gaps }
     T = window.Training (gym-plan.js), P = window.GYM_PLAN, history = saved sessions (any order), date = 'YYYY-MM-DD', opts = { week, pull: 'Pull-up' | 'Bar row', dbStep: kg per dumbbell, default 5 }.
   A saved set is { kg, reps | sec, left, test }. A saved exercise is { name, key, sets, implement }. A saved session has date, kept ('full' | 'swap' | 'minimum'), week, exercises, cardio, runs. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Fill = factory();
})(this, function () {
  'use strict';
  var KEYS = [[/^Back squat/i, 'squat'], [/^Bench press \(block\)/i, 'benchblock'], [/^Bench press/i, 'bench'], [/^(Pull-up|Bar row)/i, 'pullup'], [/^Hip thrust/i, 'hipthrust'], [/^Dead bug/i, 'deadbug'],
    [/^Side plank/i, 'sideplank'], [/glute bridge/i, 'bridge'], [/^Romanian/i, 'rdl'], [/^Incline/i, 'incline'], [/^Cable lat pulldown \(block\)/i, 'pulldownblock'], [/^Cable lat pulldown/i, 'pulldown'],
    [/^Rear-foot/i, 'split'], [/^Goblet split/i, 'goblet'], [/carry/i, 'carry']];
  var SPEC = {
    // starting numbers (13.5, first time an exercise appears) come from his practice session of 17/12/2026: first = kg, startReps = reps per set
    squat: { type: 'bar', step: 5 }, bench: { type: 'bar', step: 5, small: 50 }, incline: { type: 'db', step: 5, first: 25, startReps: 6 }, rdl: { type: 'bar', step: 5, first: 60, startReps: 10 }, hipthrust: { type: 'bar', step: 5 },
    benchblock: { type: 'follow', from: 'bench', day: 1 }, pulldownblock: { type: 'follow', from: 'pulldown', day: 4 }, pulldown: { type: 'cable', first: 30, startReps: 10 },
    pullup: { type: 'pull' }, split: { type: 'ball', first: 12, startReps: 10 }, goblet: { type: 'ball', first: 12, startReps: 8 }, carry: { type: 'carry', first: 20 },
    deadbug: { type: 'bw' }, sideplank: { type: 'bw', sec: true }, bridge: { type: 'bridge' }
  };
  function keyOf(name) { name = String(name || ''); for (var i = 0; i < KEYS.length; i++) if (KEYS[i][0].test(name)) return KEYS[i][1]; return ''; }
  function range(text) { var m = /(\d+)\s+to\s+(\d+)/.exec(String(text || '')); return m ? [+m[1], +m[2]] : null; }
  function floor5(x) { return Math.floor(x / 5 + 1e-9) * 5; }
  function num(v) { v = parseFloat(v); return isFinite(v) ? v : null; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function dmy(s) { return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); }
  function isoDiff(a, b) { return Math.round((Date.parse(a + 'T12:00:00Z') - Date.parse(b + 'T12:00:00Z')) / 864e5); }

  function build(T, P, history, date, opts) {
    opts = opts || {};
    var pl = P.plan, gaps = [], hist = (history || []).filter(function (h) { return h && h.date && h.date < date; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var DB = +opts.dbStep > 0 ? +opts.dbStep : 5;   // the dumbbell step, kg per dumbbell: 5 (one 2.5 kg plate on each end) unless he changes it
    var HANDLE = +opts.handle > 0 ? +opts.handle : null, DBMAX = +opts.dbMax > 0 ? +opts.dbMax : null, CABLE = +opts.cableStep > 0 ? +opts.cableStep : null;   // equipment numbers he enters once (settings): blank until he answers
    var wk = +opts.week || 0, practice = wk < 1;
    var doc = { weekOne: T.addDays(T.mondayOf(date), -7 * ((practice ? 1 : wk) - 1)) };   // before week one a day is shown with week one's targets (practice)
    var s = T.sessionOf(doc, P, date); if (!s) return null;
    function planned(w) { return pl.types[w >= 1 ? T.planWeek(w) : 1] || {}; }   // after week 13 the weeks 10 to 13 come again; the number he sees goes on
    var week = s.week, ty = s.type, left = +planned(week).left || 4;
    function typeOfWeek(w) { return planned(w).type || 'normal'; }
    function leftOfWeek(w) { return +planned(w).left || 4; }

    // ---- the saved sets of one exercise, newest last: only sessions kept in full, not Lighter weeks, test sets left out
    function exOf(h, key) { var e = (h.exercises || []).filter(function (x) { return (x.key || keyOf(x.name)) === key; })[0]; return e || null; }
    function logged(key, any) {
      var out = [];
      hist.forEach(function (h) { var e = exOf(h, key); if (!e) return; if (!any && (h.kept && h.kept !== 'full')) return; if (!any && typeOfWeek(h.week) === 'lighter') return;
        var wt = SPEC[key] && /^(bar|db|cable|ball)$/.test(SPEC[key].type), sets = (e.sets || []).filter(function (z) { return !z.test && (wt ? num(z.kg) != null : (num(z.kg) != null || num(z.reps) != null || num(z.sec) != null)); });
        if (sets.length) out.push({ date: h.date, week: h.week, e: e, sets: sets, implement: e.implement || '', practice: h.practice === true || h.week === 0 }); });
      return out;
    }
    function lastTest(key) { var v = null; hist.forEach(function (h) { var e = exOf(h, key); if (e) (e.sets || []).forEach(function (z) { if (z.test && num(z.kg) != null) v = { kg: num(z.kg), date: h.date }; }); }); return v; }
    function lastKg(r) { return num(r.sets[r.sets.length - 1].kg); }
    function minLeft(r) { var m = null; for (var i = 0; i < r.sets.length; i++) { var l = num(r.sets[i].left); if (l == null) return null; if (m == null || l < m) m = l; } return m; }
    function atTop(r, hi, f) { return r.sets.every(function (z) { return (num(z[f]) || 0) >= hi; }); }
    function belowBottom(r, lo, f) { return r.sets.some(function (z) { return (num(z[f]) || 0) < lo; }); }
    // a swap or 20-minute session on this weekday after the last full one: the old numbers carry forward with no step (13.5)
    function afterSwap(lastFull) { var late = null, dw = new Date(date + 'T12:00:00').getDay(); hist.forEach(function (h) { if (h.date > lastFull.date && (h.kept === 'swap' || h.kept === 'minimum') && new Date(h.date + 'T12:00:00').getDay() === dw) late = h; }); return late; }

    function repsFrom(last, n, lo, hi, plus, f) {
      var out = []; for (var j = 0; j < n; j++) { var z = last.sets[Math.min(j, last.sets.length - 1)], v = num(z[f]); out.push(v == null ? lo : clamp(v + (plus ? 1 : 0), lo, hi)); }
      return out;
    }
    function monday(dayNum) { return T.addDays(T.mondayOf(date), dayNum - 1); }
    function sameWeekKg(key, dayNum) {
      var a = T.mondayOf(date), b = T.addDays(a, 6), r = null;
      hist.forEach(function (h) { if (h.date >= a && h.date <= b) { var e = exOf(h, key); if (e) { var ws = (e.sets || []).filter(function (z) { return !z.test && num(z.kg) != null; }); if (ws.length) r = num(ws[ws.length - 1].kg); } } });
      if (r != null) return { kg: r, from: 'logged' };
      return { kg: null, from: 'none' };
    }

    // ---- one exercise
    function itemFor(x) {
      var key = keyOf(x.name), sp = SPEC[key]; if (!sp) return { key: key, name: x.name, unsupported: true, sets: [], range: range(x.reps) };
      var r = range(x.reps) || [8, 12], lo = r[0], hi = r[1], n = x.sets, f = (key === 'sideplank' || key === 'carry') ? 'sec' : 'reps', perSide = /per (side|leg)/i.test(x.reps);
      var name = key === 'pullup' ? (opts.pull === 'Bar row' ? 'Bar row' : 'Pull-up') + ' (or ' + (opts.pull === 'Bar row' ? 'pull-up' : 'bar row') + ')' : x.name;
      var it = { key: key, name: x.name, show: name, type: sp.type, unit: f === 'sec' ? 'seconds' : 'reps', perSide: perSide, range: r, left: sp.type === 'bw' || sp.type === 'carry' ? null : left, implement: '', sets: [], notes: [], why: '', bw: false, week: week };
      var hasKg = !(sp.type === 'bw' || sp.type === 'bridge');
      it.how = ({ incline: 'Adjustable dumbbells: the weight is per dumbbell, handle included. Load both ends the same.', split: 'Back foot on the bench, held at the chest.', goblet: 'Held at the chest.', rdl: 'On the bar in the rack.', squat: 'On the bar in the rack.', bench: 'On the bar in the rack.' })[key] || '';
      function setAll(kg, reps, extra) { it.sets = []; for (var j = 0; j < n; j++) it.sets.push({ kg: kg == null ? '' : kg, reps: f === 'reps' ? (Array.isArray(reps) ? reps[j] : reps) : '', sec: f === 'sec' ? (Array.isArray(reps) ? reps[j] : reps) : '' }); }
      var all = logged(key), last = all[all.length - 1] || null, prev = all[all.length - 2] || null, w;

      // Lighter week: the weight of the last Normal or Test week, unchanged, one set fewer (13.5 rule 6); the reps as he logged them
      if (ty === 'lighter' && last) {
        w = lastKg(last); setAll(w, repsFrom(last, n, lo, hi, false, f));
        if (last.implement) it.implement = last.implement;
        it.why = 'Lighter week: last weight ' + (w != null && w !== '' ? w + ' kg' : 'unchanged') + ', one set fewer.'; return fin(it, key, sp);
      }
      if (sp.type === 'follow') {   // Wednesday bench and Friday pulldown follow the same week's Monday bench or Thursday pulldown
        var fk = sameWeekKg(sp.from, sp.day), kg = fk.kg;
        if (kg == null && !hist.some(function (h) { return exOf(h, sp.from); })) kg = null;
        if (kg == null) { var pre = itemNow(sp.from); kg = pre ? (pre.sets.filter(function (z) { return !z.test; }).map(function (z) { return z.kg; }).filter(function (v) { return v !== ''; })[0]) : null; if (kg === undefined) kg = null; }
        setAll(kg, last ? repsFrom(last, n, lo, hi, true, 'reps') : lo);
        it.why = kg != null ? 'Same weight as ' + (sp.from === 'bench' ? "Monday's bench press" : "Thursday's pulldown") + ' this week' + (fk.from === 'logged' ? '' : ' (as pre-filled for that day)') + '.' : 'No weight yet for ' + (sp.from === 'bench' ? "Monday's bench press" : "Thursday's pulldown") + ' this week: enter it.';
        if (!last) it.notes.push('First time: a new exercise starts at the bottom of the range (' + lo + ' reps), then adds.');
        return fin(it, key, sp);
      }
      if (!last) {   // first time the exercise appears (13.5)
        var first = sp.first != null ? sp.first : '', r0 = sp.startReps != null ? sp.startReps : lo;
        if (sp.type === 'ball') it.implement = 'ball'; if (sp.type === 'db') it.implement = 'db';
        if (key === 'squat' && ty !== 'test') { it.notes.push('No weight yet: if the test is skipped, 45 kg is the suggestion.'); }
        setAll(first === '' ? '' : first, r0);
        if (hasKg && first === '' && key !== 'squat') it.notes.push('First time: you enter the weight (the empty 20 kg bar if unsure).');
        if (sp.startReps == null) it.notes.push('First time: a new exercise starts at the bottom of the range (' + lo + (f === 'sec' ? ' seconds' : ' reps') + (perSide ? ' per side' : '') + '), then adds.');
        it.why = first !== '' ? 'First time: the programme starts at ' + first + ' kg' + (sp.startReps != null ? ', ' + sp.startReps + ' reps' + (perSide ? ' per leg' : '') : '') + ' (your session of 17/12/2026).' : (hasKg ? 'First time: the programme leaves the weight for you to enter.' : 'Body weight.');
        if (sp.type === 'bw' || sp.type === 'bridge') it.bw = true;
        return fin(it, key, sp);
      }
      // his practice session (before week 1): the starting point exactly as he did it; it never feeds the step rules (13.5: he did not log reps left)
      if (last.practice) {
        w = lastKg(last); setAll(w, repsFrom(last, n, lo, hi, false, f)); it.implement = last.implement || (sp.type === 'ball' ? 'ball' : sp.type === 'db' ? 'db' : '');
        it.why = 'Your numbers of ' + dmy(last.date) + ' are the starting point' + (w != null ? ' (' + w + ' kg)' : '') + '. No step yet: reps left were not logged.'; return fin(it, key, sp);
      }
      w = lastKg(last); var impl = last.implement || '', plan = null, lowL = minLeft(last), topAll = atTop(last, hi, f), cw = last.week;
      var swapAfter = afterSwap(last);
      if (swapAfter) { setAll(w, repsFrom(last, n, lo, hi, false, f)); it.implement = impl; it.why = (swapAfter.kept === 'minimum' ? 'After a 20-minute session' : 'After a swap session') + ': the same weight and reps as before, no step.'; return fin(it, key, sp); }
      var tgtL = leftOfWeek(cw), tgtNext = left;
      if (sp.type === 'bar' || sp.type === 'cable') {
        var step = sp.step || 0, small = sp.small && w != null && w < sp.small;
        var drop = prev && belowBottom(last, lo, f) && belowBottom(prev, lo, f);
        if (drop) { plan = { kg: sp.type === 'cable' ? w : Math.max(20, w - 5), reps: lo, why: 'A set was below ' + lo + ' reps two sessions in a row: ' + (sp.type === 'cable' ? 'one notch off the cable' : '5 kg off') + ' and the bottom reps.' }; }
        else if (topAll && lowL != null && lowL >= tgtL && (!small || (prev && atTop(prev, hi, f) && minLeft(prev) != null && minLeft(prev) >= leftOfWeek(prev.week)))) {
          plan = { kg: sp.type === 'cable' ? w : w + step, reps: lo, why: 'Every set reached ' + hi + ' with ' + lowL + ' or more reps left: ' + (sp.type === 'cable' ? 'one notch up on the cable' : '+' + step + ' kg') + ', bottom reps.' };
        } else if (cw <= 3 && lowL != null && lowL >= tgtNext + 2) {
          plan = { kg: sp.type === 'cable' ? w : w + step, reps: lo, why: 'It was clearly too light (' + lowL + ' reps left): ' + (sp.type === 'cable' ? 'one notch up on the cable' : '+' + step + ' kg') + ', bottom reps.' };
        }
        if (plan) { setAll(plan.kg, plan.reps); it.why = plan.why; if (sp.type === 'cable') { it.notch = { dir: drop ? -1 : 1, step: CABLE }; it.notes.push((drop ? 'Press the button to take off one notch' : 'Last time\'s weight is filled. Press the button to add one notch') + (CABLE ? ' (' + CABLE + ' kg).' : ': the size of a notch is not set yet, so type the new number yourself.')); if (!CABLE) gaps.push('cable notch'); } }
        else { setAll(w, repsFrom(last, n, lo, hi, true, f)); it.why = 'Same weight' + (w != null ? ' (' + w + ' kg)' : '') + ', one more rep than last time (not above ' + hi + (lowL == null ? '; reps left were not logged' : '') + ').'; }
      } else if (sp.type === 'db') {   // dumbbell lifts (13.5): the step is 5 kg per dumbbell; reps climb to the top (15) first; after a step the reps restart at the bottom
        var dropD = prev && belowBottom(last, lo, f) && belowBottom(prev, lo, f), lightD = cw <= 3 && lowL != null && lowL >= tgtNext + 2;
        if (dropD) { plan = { kg: w - DB, reps: lo, why: 'A set was below ' + lo + ' reps two sessions in a row: one dumbbell step off (' + DB + ' kg per dumbbell) and the bottom reps.' }; it.notes.push('Do not go below the handle plus one 2.5 kg plate on each end.'); gaps.push('dumbbell floor'); }
        else if (DBMAX != null && w + DB > DBMAX && ((topAll && lowL != null && lowL >= tgtL) || lightD)) { setAll(w, repsFrom(last, n, lo, hi, true, f)); it.why = 'Same weight (' + w + ' kg each): the next step is above your dumbbell maximum (' + DBMAX + ' kg).'; gaps.push('dumbbell maximum'); it.implement = 'db'; return fin(it, key, sp); }
        else if (topAll && lowL != null && lowL >= tgtL) plan = { kg: w + DB, reps: lo, why: 'Every set reached ' + hi + ' with ' + lowL + ' or more reps left: the dumbbell step (+' + DB + ' kg per dumbbell, one 2.5 kg plate on each end), bottom reps.' };
        else if (lightD) plan = { kg: w + DB, reps: lo, why: 'It was clearly too light (' + lowL + ' reps left): the dumbbell step (+' + DB + ' kg per dumbbell), bottom reps.' };
        if (plan) { setAll(plan.kg, plan.reps); it.why = plan.why; }
        else { setAll(w, repsFrom(last, n, lo, hi, true, f)); it.why = 'Same weight (' + w + ' kg each), one more rep than last time (not above ' + hi + (lowL == null ? '; reps left were not logged' : '') + ').'; }
        it.implement = 'db';
      } else if (sp.type === 'ball') {   // split squats (13.5): the 12 kg slam ball, then one adjustable dumbbell held at the chest; Thursday and Friday each follow the levels on their own
        var dropB = prev && belowBottom(last, lo, f) && belowBottom(prev, lo, f), upB = topAll && lowL != null && lowL >= tgtL;
        if (impl === 'db') {
          var lightB = cw <= 3 && lowL != null && lowL >= tgtNext + 2, dbs = all.filter(function (r0) { return r0.implement === 'db'; }), firstDb = dbs.length ? lastKg(dbs[0]) : null;
          var firstLevel = HANDLE != null ? w <= HANDLE + 10 + 1e-9 : (firstDb != null && w <= firstDb + 1e-9);   // the first dumbbell level: handle plus two plates on each end
          if (dropB && firstLevel) { setAll(12, hi); it.implement = 'ball'; it.why = 'A set was below ' + lo + ' reps two sessions in a row on the first dumbbell level: back to the 12 kg slam ball, at ' + hi + ' per leg.'; }
          else if (dropB) { setAll(w - DB, lo); it.why = 'A set was below ' + lo + ' reps two sessions in a row: ' + DB + ' kg off the dumbbell (one 2.5 kg plate off each end) and the bottom reps.'; it.notes.push('Do not go below the handle plus one 2.5 kg plate on each end.'); if (HANDLE == null) gaps.push('dumbbell floor'); it.implement = 'db'; }
          else if ((upB || lightB) && DBMAX != null && w + DB > DBMAX) { setAll(w, repsFrom(last, n, lo, hi, true, f)); it.why = 'Same weight (' + w + ' kg): the next step is above your dumbbell maximum (' + DBMAX + ' kg).'; gaps.push('dumbbell maximum'); it.implement = 'db'; }
          else if (upB || lightB) { setAll(w + DB, lo); it.why = (upB ? 'Every set reached ' + hi + ' per leg with ' + lowL + ' or more reps left' : 'It was clearly too light (' + lowL + ' reps left)') + ': one more 2.5 kg plate on each end (+' + DB + ' kg), bottom reps.'; it.implement = 'db'; }
          else { setAll(w, repsFrom(last, n, lo, hi, true, f)); it.why = 'Same weight (' + w + ' kg), one more rep than last time (not above ' + hi + (lowL == null ? '; reps left were not logged' : '') + ').'; it.implement = 'db'; }
        } else if (dropB) {   // no lighter implement than the slam ball: the weight stays, the reps start again at the bottom
          setAll(w, lo); it.implement = 'ball'; it.why = 'A set was below ' + lo + ' reps two sessions in a row: there is nothing lighter than the slam ball, so the weight stays (' + w + ' kg) and the reps start again at ' + lo + '. If it still fails, use the easier-on-my-back version.';
        } else if (upB) {   // the early step (rule 3) never applies on the ball: reps climb to the top first
          var firstW = HANDLE != null ? HANDLE + 10 : '';
          setAll(firstW, 8); it.implement = 'db'; it.why = 'Every set reached ' + hi + ' per leg with ' + lowL + ' or more reps left: one adjustable dumbbell, handle plus two 2.5 kg plates on each end' + (HANDLE != null ? ' (' + firstW + ' kg)' : ' (about 13 to 14 kg)') + ', bottom reps.';
          it.notes.push('Hold it upright at the chest.' + (HANDLE != null ? '' : ' The first time, type the weight you use, handle included: the app keeps it.')); if (HANDLE == null) gaps.push('dumbbell weight');
        } else { setAll(w, repsFrom(last, n, lo, hi, true, f)); it.implement = 'ball'; it.why = 'Same slam ball (' + w + ' kg), one more rep than last time (not above ' + hi + (lowL == null ? '; reps left were not logged' : '') + ').'; }
      } else if (sp.type === 'pull') {
        w = w || 0;
        if (topAll) { setAll(6, lo); it.why = 'Every set reached ' + hi + ': hold the 6 kg bell between your feet, bottom reps.'; }
        else { setAll(w || '', repsFrom(last, n, lo, hi, true, 'reps')); it.why = 'One more rep than last time (not above ' + hi + ').'; }
      } else if (sp.type === 'carry') {
        if (atTop(last, hi, 'sec')) { setAll(26, lo); it.notes.push('Two-hand farmer carry with both bells (20 kg and 6 kg: 26 kg in all).'); it.why = '45 seconds on every set: switch to the two-hand carry, 30 seconds.'; }
        else { var secs = []; for (var q = 0; q < n; q++) { var z = last.sets[Math.min(q, last.sets.length - 1)]; secs.push(num(z.sec) == null ? lo : clamp(num(z.sec) + 5, lo, hi)); } setAll(w, secs); it.why = '5 seconds more than last time (not above ' + hi + ').'; }
      } else if (sp.type === 'bridge') {
        var single = last.implement === 'single' || (key === 'bridge' && atTop(last, 15, 'reps') && last.implement !== 'single');
        if (last.implement === 'single') { it.range = [8, 12]; it.implement = 'single'; setAll('', repsFrom(last, 2, 8, 12, true, 'reps')); it.why = 'Single-leg bridge: one more rep than last time (not above 12).'; }
        else if (atTop(last, hi, 'reps')) { it.range = [8, 12]; it.implement = 'single'; it.sets = [{ kg: '', reps: 8, sec: '' }, { kg: '', reps: 8, sec: '' }]; it.perSide = true; it.notes.push('Single-leg bridge, 8 per leg.'); it.why = '15 on every set: single-leg bridge, 2 sets of 8 per leg.'; }
        else { setAll('', repsFrom(last, n, lo, hi, true, 'reps')); it.why = 'One more rep than last time (not above ' + hi + ').'; }
        it.bw = true;
      } else if (sp.type === 'bw') {
        setAll('', repsFrom(last, n, lo, hi, true, f)); it.bw = true; it.why = (f === 'sec' ? '5 seconds more' : 'One more rep') + ' than last time' + (' (not above ' + hi + ').'); if (f === 'sec') it.sets.forEach(function (z, j) { var v0 = num((last.sets[Math.min(j, last.sets.length - 1)] || {}).sec); z.sec = v0 == null ? lo : clamp(v0 + 5, lo, hi); });
      }
      return fin(it, key, sp);
    }
    function itemNow(key) { var x = (pl.lifts[+(key === 'bench' ? 1 : 4)] || []).filter(function (y) { return keyOf(y.name) === key; })[0]; return x ? itemFor(x) : null; }
    function fin(it, key, sp) {
      it.plain = it.sets;   // the sets without a test week's test: the 20-minute version has no test
      // test weeks (13.3): Monday squat and bench set 1 is the test (5 reps, weight left for him), sets 2 and 3 are 8 reps at 80% of the test weight
      if (ty === 'test' && (key === 'squat' || key === 'bench') && it.sets.length >= 3) {
        var tt = lastTest(key), sug = tt ? tt.kg + 5 : '', back = sug !== '' ? Math.max(20, floor5(sug * 0.8)) : '';
        it.sets = [{ kg: sug, reps: 5, sec: '', test: true }, { kg: back, reps: 8, sec: '' }, { kg: back, reps: 8, sec: '' }];
        it.testKey = key; it.backoff = true;
        it.notes.unshift(tt ? 'Test set: 5 reps. Suggestion ' + sug + ' kg (the last test, ' + tt.kg + ' kg, plus 5). Enter the weight you did; sets 2 and 3 follow at 80%.' : 'Test set: 5 reps, enter the weight after your ramp-up. Sets 2 and 3 follow at 80% of it.');
        it.why = 'Test week: one test set of 5, then 2 sets of 8 at 80% of the test weight.';
      }
      return it;
    }

    var items = [], cardio = [];
    if (ty === 'test' && s.dow === 4) items.push({ key: 'pullup', name: 'Pull-up (or bar row)', show: (opts.pull === 'Bar row' ? 'Bar row' : 'Pull-up') + ' test', type: 'pull', unit: 'reps', perSide: false, range: [1, 99], left: null, implement: '', sets: [{ kg: '', reps: '', sec: '', test: true }], notes: ['Test set, first thing after the warm-up: as many clean reps as you can. The number is left blank for you.'], why: 'Test week, Thursday: the pull-up test.', bw: true, testKey: 'pullup', testOnly: true, week: week });
    s.lifts.forEach(function (x) {
      if (x.cardio) { cardio.push(cardioFor(x)); return; }
      var it = itemFor(x); items.push(it);
    });
    function hrText(kind) { return kind === 'hard' ? [160, 180] : [125, 145]; }
    function cardioFor(x) {
      var reps = String(x.reps || ''), nm = x.name, c = { name: nm, id: nm, min: '', hr: hrText('easy'), hrMax: null, km: '', efforts: null, test: false, note: '', text: reps, order: items.length };
      var m;
      if (/^Easy ride/i.test(nm)) { m = /(\d+)\s*min/.exec(reps); c.min = m ? +m[1] : ''; c.note = 'Easy: you can talk in full sentences. Go by heart rate, not speed.'; c.kind = 'easy'; }
      else if (/^Easy bike finisher/i.test(nm)) { c.min = 10; c.kind = 'finisher'; c.note = 'Easy, 125 to 145 beats a minute.'; }
      else if (/20-minute ride test/i.test(nm) || /^see the test/i.test(reps)) { c.test = true; c.kind = 'test'; c.min = 20; c.text = '';  /* 18/12/2026 (hj-mxt0q8p8 point 7): no "see the test below" line; the test is the next paragraph */ c.hr = [160, 180]; c.hrMax = 185; c.note = '15 minutes easy warm-up with 2 short pickups, then 20 minutes at a hard but steady pace you could just hold. Same route, same direction, same time of day. Write the distance and the average heart rate of the 20 minutes.'; }
      else { // bike intervals or an easy spin
        var e = /(\d+)(?:\s+hard efforts)?\s+of\s+(\d+)\s+min,\s*(\d+)\s+min easy/i.exec(reps);
        if (e) { c.kind = 'intervals'; c.efforts = { n: +e[1], len: +e[2], easy: +e[3] }; c.min = 40; c.hr = [125, 145]; c.hard = [160, 180]; c.hrMax = 185; c.note = 'Warm up 10 minutes easy, then the hard efforts (you can say only a few words, never above 185), easy between, then 8 to 10 minutes easy. The bike part is about 40 minutes.'; }
        else { m = /(\d+)\s*min/.exec(reps); c.kind = 'spin'; c.min = m ? +m[1] : ''; c.note = 'Easy spin, no hard efforts.'; }
      }
      var lastKm = null; hist.forEach(function (h) { (h.cardio || []).forEach(function (z) { if (z.kind === c.kind && num(z.km) != null) lastKm = num(z.km); }); });
      c.km = ''; c.lastKm = c.test ? null : lastKm; if (c.test) c.min = 20;   // kilometres are never a target: the last ride of the same kind is shown as a grey reading, blank for the first
      return c;
    }

    // ---- Monday's runs (13.6): the step to pre-fill
    var run = null;
    if (s.run) {
      var ORD = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'], step, rs = (pl.run && pl.run.steps) || {};
      var attempts = hist.filter(function (h) { return h.runs && /^S\d$/.test(h.runs.step || '') && !h.runs.swap && h.kept !== 'minimum'; });
      function complete(h) { return !!h.runs.done && h.runs.tight === 'no' && h.kept === 'full'; }
      var lastA = attempts[attempts.length - 1], doneS = attempts.filter(complete), lastDone = doneS[doneS.length - 1];
      var anyRun = hist.filter(function (h) { return h.runs && (h.runs.shoes || []).length && !h.runs.swap; }), lastRunDate = anyRun.length ? anyRun[anyRun.length - 1].date : '';
      var why = '';
      if (week === 1) { step = 'E1'; why = 'Week 1: relaxed fast runs.'; }
      else if (ty === 'test' || ty === 'lighter') { step = 'E2'; why = (ty === 'test' ? 'Test' : 'Lighter') + ' week: easy runs only, never sprints.'; }
      else if (!lastA) { step = 'S1'; why = 'No sprint-step done yet: the first step.'; }
      else if (complete(lastA)) { step = ORD[Math.min(ORD.indexOf(lastA.runs.step) + 1, 5)]; why = 'Last time (' + lastA.runs.step + ') was done in full with no tightness: the next step.'; }
      else { step = lastA.runs.step; why = 'Last time (' + lastA.runs.step + ') was not done in full or tightness was not "no": the same step again.'; }
      if (ty === 'normal' && week !== 1 && lastRunDate && isoDiff(date, lastRunDate) >= 14) { var base = lastDone ? ORD.indexOf(lastDone.runs.step) : 0; step = ORD[Math.max(0, base - (lastDone ? 1 : 0))]; why = '14 days or more since your last run: one step below the last one done in full.'; }
      var st = rs[step];
      if (st) { run = Object.assign({}, s.run, { step: step, runs: st.runs, dist: st.dist, effort: st.effort, rest: st.rest, buildup: st.buildup, easy: /^E/.test(step), why: why }); }
    }
    return { s: s, week: week, type: ty, practice: practice, left: left, items: items, cardio: cardio, run: run, gaps: gaps.filter(function (g, i, a) { return a.indexOf(g) === i; }) };
  }
  return { v: 25, build: build, keyOf: keyOf, range: range, floor5: floor5 };
});
