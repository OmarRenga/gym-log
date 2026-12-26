/* What the pages look like: the front page and the session as one list (Omar picked "Whole list", 23/12/2026). Every press is handled in ui.js. */
(function () {
  'use strict';
  var G = window.GE, D = window.GD, f = G.fnum;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var I = { tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', more: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg>', back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>', gear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>' };
  var BACK = 'Back pain 4+: no weights. 7+, or a numb or weak leg: stop, see a doctor or physiotherapist.';
  function u(x) { return x.unit === 'sec' ? 'sec' : 'reps'; }
  function pair(x, z) { if (!z) return ''; if (x.kind === 'run') return z.sec !== '' ? f(z.sec) + ' s' : ''; if (x.kind === 'ride') return f(z.min) + ' min' + (z.km !== '' && z.km != null ? ', ' + f(z.km) + ' km' : ''); var v = f(z.v) || '?'; return (x.hasKg && z.kg !== '' && z.kg != null ? f(z.kg) + ' × ' : '') + v + (x.unit === 'sec' ? ' s' : ''); }
  function mode(ss) { return ss.inPlan && G.inDays(ss.date) ?   // a day he took out after ticking sets has no other versions to choose from
     '<button class="mode" data-act="mode">' + esc(G.KEPT[ss.kept] || G.KEPT.full) + I.down + '</button>' : '<span class="mode"></span>'; }
  function bar(ss) { var c = G.counts(ss); return '<header class="bar"><button class="ic" data-act="home" aria-label="Back to the front page">' + I.back + '</button><span class="clock" data-clock>0:00</span>' + mode(ss) + '<span class="cnt"><b>' + c.done + '</b>/' + c.total + '</span><button class="fin" data-act="finish">Finish</button></header><p class="warn" id="warn">' + BACK + '</p>'; }
  function tick(i, j, z, label) { return '<button class="tick' + (z.done ? ' on' : '') + '" data-tick="' + i + ':' + j + '" aria-pressed="' + z.done + '" aria-label="' + esc(label) + '"><i>' + I.tick + '</i></button>'; }
  function cell(i, j, k, v, unit, name, cls) { var b = v === '' || v == null; return '<button class="num' + (b ? ' blank' : '') + (cls ? ' ' + cls : '') + '" data-num="' + i + ':' + j + ':' + k + '" aria-label="' + esc(name + ', ' + (b ? 'not set' : f(v)) + ' ' + unit + ', change') + '"><b>' + (b ? '–' : esc(f(v))) + '</b><small>' + unit + '</small></button>'; }
  function idx(i, j, x, z) { return x.kind !== 'lift' ? '<span class="ix">' + (j + 1) + '</span>' : '<button class="ix' + (z.warm ? ' w' : '') + '" data-warm="' + i + ':' + j + '" aria-pressed="' + z.warm + '" aria-label="Set ' + (j + 1) + ', ' + (z.warm ? 'warm-up, does not count' : 'press to mark as warm-up') + '">' + (z.warm ? 'W' : z.test ? '<small>Test</small>' : j + 1) + '</button>'; }
  // the reps he could still have done: shown from the first logged set on, so it is seen before it is saved
  // the lines above the sets stay when he ticks: a line that goes away pulls the next set under his finger. On a day gone by they are left out
  function over(ss, x) { return G.doneN(x) && ss.end && ss.date < G.today(); }
  function must(ss, x, i) { var a = Math.max.apply(null, [0].concat(x.sets.map(function (z) { return z.asks || 0; }))); return x.must && !over(ss, x) ? '<p class="must">' + esc(x.must) + '</p>' + (a ? '<button class="soft" data-asked="' + i + '"><b>Take ' + f(a) + ' kg</b></button>' : '') : ''; }
  function more(i, x) { var n = G.nextSet(x); return x.leftNow == null || (n >= 0 && n < x.sets.length - 1 && !G.doneN(x)) ? '' : '<button class="lft" data-left="' + i + '">Could still do<b>' + x.leftNow + ' more</b></button>'; }
  // an exercise that loads the lower back says so, with the gentler one a press away; once he has begun it the press only says so
  function soft(ss, i, x) { return ss.kept === 'swap' || !x.load || x.orig || over(ss, x) ? '' : '<button class="soft" data-soft="' + i + '">Loads the lower back.<b>Gentler: ' + esc(G.softName(x, ss.src)) + '</b></button>'; }
  function what(x, j) { return x.kind === 'run' ? 'Run ' + (j + 1) : x.kind === 'ride' ? x.name : 'Set ' + (j + 1); }
  // one row: number, last time, figures, tick. Used by the list and by the open exercise
  function row(i, j, x, isNext) {
    var z = x.sets[j], n = x.name + ' ' + what(x, j).toLowerCase(), mid;
    if (x.kind === 'run') mid = '<span class="was">' + (z.shoe === 'shoes' ? '' : z.shoe === 'barefoot' ? 'barefoot' : 'barefoot shoes') + '</span><span class="fix"><b>' + esc(x.dist.replace(' m', '')) + '</b><small>m</small></span>' + cell(i, j, 'sec', z.sec, 'sec', n);
    else if (x.kind === 'ride') mid = cell(i, j, 'min', z.min, 'min', n) + cell(i, j, 'km', z.km, 'km', n) + cell(i, j, 'hr', z.hr, 'bpm', n);
    else mid = '<span class="was">' + (z.last ? esc(pair(x, z.last)) : '') + '</span>' + (x.hasKg ? cell(i, j, 'kg', z.kg, 'kg', n) : '<span></span>') + cell(i, j, 'v', z.v, u(x), n);
    return '<div class="row ' + x.kind + (z.done ? ' done' : '') + (isNext ? ' next' : '') + (z.warm ? ' warm' : '') + '">' + (x.kind === 'ride' ? '' : idx(i, j, x, z)) + mid + tick(i, j, z, (z.done ? 'Undo ' : 'Log ') + n) + '</div>';
  }
  function gear() { return '<button class="txt" data-act="history">History</button><button class="ic" data-act="settings" aria-label="Settings">' + I.gear + '</button>'; }
  function brief(x) { return x.kind === 'ride' ? f(x.sets[0].min) + ' min' : x.kind === 'run' ? x.sets.length + ' × ' + x.dist : x.sets.length + (x.sets.length === 1 ? ' set' : ' sets'); }
  function weeks() { var n = G.streak(); return n ? '<b>' + n + '</b> ' + (n === 1 ? 'week' : 'weeks') + ' in a row' : 'First week'; }
  function startWord(ss) { return ss.end ? 'Open' : G.counts(ss).done ? 'Carry on' : 'Start'; }
  function wk(ss) { if (!ss.inPlan) return ''; var g = ss.steps.filter(function (x) { return x.gap; })[0]; return esc(G.weekWord(ss)) + (ss.week > 13 ? '. ' + G.T.AGAIN.replace(/\.$/, '') : '') + (g ? '. ' + esc(g.name) + ': ' + esc(g.gap.charAt(0).toLowerCase() + g.gap.slice(1)) : ''); }
  function title(ss) { return ss.inPlan && D.dayAt(ss.dow) ? G.dayTitle(ss.date) || ss.title : ss.title || ss.day || 'Session'; }
  function when(d) { return d === G.today() ? 'Today' : G.NAMES[G.dow(d)] + ' ' + G.dmy(d).slice(0, 5); }

  // one line on the front page: what a link just did, or a session that has not reached the computer for a day
  function note() { var m = window.GymNote; return m ? '<p class="note' + (m.kind === 'bad' ? ' bad' : '') + '">' + esc(m.text) + '</p>' : ''; }
  // a phone that is not linked says so where he would expect the computer to follow: on My days (his calendar) and on the front page (unsent, below). The button opens Settings at Computer
  function unlinked(text) { return '<p class="wk">' + esc(text) + '</p><button class="line flush" data-act="link">Link it</button>'; }
  function late() { var s = window.GymSync; return s && s.on() && s.late() ? '<p class="wk">' + esc(s.line().text) + '</p>' : ''; }
  // no link to the computer on this phone, and a session of an earlier day has not been sent: it goes when the link is there or when he has sent it by hand. Practice sessions do not count
  function unsent() {
    var s = window.GymSync; if (s && s.on()) return ''; var l = G.past().filter(function (r) { return G.has(r) && r.date < G.today() && r.practice !== true && r.week !== 0 && !G.isSent(r); });
    return l.length ? '<button class="line flush" data-act="link">Not sent to the computer: ' + (l.length === 1 ? G.NAMES[G.dow(l[0].date)] + ' ' + G.dmy(l[0].date) : l.length + ' sessions') + '. Open Settings</button>' : '';
  }
  var list = {
    home: function (ss) {
      return '<main class="home list"><header class="hh both"><b>Gym</b><a href="food.html">Food</a>' + gear() + '</header><h1>' + when(ss.date) + '</h1><nav class="days" aria-label="This week" style="--n:' + G.week().length + '">' + G.week().map(function (d) { return '<button data-day="' + d.date + '"' + (d.date === ss.date ? ' aria-current="date"' : '') + '><b>' + d.name.slice(0, 3) + '</b><small>' + (d.done ? 'done' : d.today ? 'today' : G.dmy(d.date).slice(0, 5)) + '</small></button>'; }).join('') + '</nav>' +
        '<div class="sub"><h2>' + esc(title(ss)) + '</h2>' + mode(ss) + '</div>' + note() + unsent() + '<ol class="plain">' + ss.steps.map(function (x) { return '<li' + (G.isDone(x) ? ' class="done"' : '') + '><span>' + esc(x.name) + '</span><span>' + (G.isDone(x) ? 'done' : esc(brief(x))) + '</span></li>'; }).join('') + '</ol>' + (ss.steps.length ? '' : '<p class="none">Nothing in this day yet.</p>') + '<div class="two-t">' + (D.day(ss.dow) && !(ss.end && ss.date < G.today()) ? '<button class="txt" data-editday="' + ss.dow + '">Change this day</button>' : '') + '<button class="txt" data-go="days">My days</button></div><p class="streak">' + weeks() + '</p><p class="wk">' + wk(ss) + '</p>' + late() + '</main><div class="foot"><p>' + BACK + '</p>' + (ss.steps.length ? '<button class="go" data-act="start">' + startWord(ss) + ' ' + G.NAMES[ss.dow] + '</button>' : '<button class="go" data-editday="' + ss.dow + '">Choose exercises</button>') + '</div>';
    },
    session: function (ss) {
      var at = G.nextStep(ss);
      return bar(ss) + '<main class="s-list">' + ss.steps.map(function (x, i) { var nx = i === at ? G.nextSet(x) : -1; return '<section class="ex' + (G.isDone(x) ? ' all' : '') + '" data-ex="' + i + '"><div class="exh"><h2>' + esc(x.name) + '</h2><button class="ic" data-more="' + i + '" aria-label="Notes, past sessions and more for ' + esc(x.name) + '">' + I.more + '</button></div><p class="guide">' + esc(x.guide) + (x.kind === 'ride' && +x.sets[0].lastKm > 0 ? '. Last time ' + f(x.sets[0].lastKm) + ' km' : '') + '</p>' + must(ss, x, i) + soft(ss, i, x) + x.sets.map(function (z, j) { return row(i, j, x, j === nx); }).join('') + more(i, x) + '</section>'; }).join('') + (D.day(ss.dow) && ss.inPlan && !ss.end ? '<button class="line mid" data-editday="' + ss.dow + '" data-from="session">Change this day</button>' : '') + '<button class="go end" data-act="finish">Finish</button></main>';
    }
  };

  window.GV = { unlinked: unlinked, esc: esc, I: I, pair: pair, what: what, pages: list, when: when, v: 25 };
})();
