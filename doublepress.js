/* One press does one thing (24/12/2026, faults 373 and 374). On version 22 a second tap in the same place took a set off again, or pressed what had moved there: another set, "Yes, tick and finish".
   A tap within 0.6 seconds and 30 pixels of the last one that was taken is not taken, whatever stands there now: a button, a link, a field, the dark edge.
   Taken: a quick button after a quick one of the same kind, because they stand close and do not move: the digits, minus and plus of the pad; minus and plus beside a number; 15 seconds of rest less or more.
   A tap on no button counts as the last one too. Keys and presses by a program (detail 0) are left alone.
   The same rule as in version 23, which had it inside ui.js. Here it is the first script of index.html and food.html, on the window, so that nothing hears a tap before it,
   and it is remembered over a page change (Gym to Food, a reload), because the second tap can land on the next page. */
(function () {
  'use strict';
  var KEY = 'gym-press', last = null, label = null, zero = performance.timeOrigin || Date.now() - performance.now(); try { last = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
  var at = function (e) { return e.target && e.target.closest ? e.target.closest('button,a,summary,input,select,textarea,label,[data-close],[data-veil]') : null; };
  var mark = function (b) { return b ? b.tagName + b.id + JSON.stringify(Object.assign({}, b.dataset)) : ''; };
  var kind = function (b) { var d = b ? b.dataset : {}; return d.key || d.step ? 'pad' : d.pm ? 'pm' : d.rest && d.rest !== 'skip' ? 'rest' : ''; };
  // the place on the glass, not on the page: with the keyboard open or the page enlarged the two are not the same, and they move apart when the page changes between two taps
  var spot = function (e) { var v = window.visualViewport || {}, k = v.scale || 1; return { x: (e.clientX - (v.offsetLeft || 0)) * k, y: (e.clientY - (v.offsetTop || 0)) * k }; };
  var twice = function (e, b) { var p = spot(e); var gap = last ? zero + e.timeStamp - last.t : -1;
    return gap >= 0 && gap < 600 && !(label && b && label.control === b && gap < 100) && Math.hypot(p.x - last.x, p.y - last.y) <= 30 && !(kind(b) && kind(b) === last.k); };   // a label passes its own click on to its field at once
  var stop = function (e) { e.stopImmediatePropagation(); e.preventDefault(); };
  window.addEventListener('click', function (e) {
    if (!e.detail) return; var b = at(e); if (twice(e, b)) return stop(e);
    var p = spot(e); last = { x: p.x, y: p.y, t: zero + e.timeStamp, m: mark(b), k: kind(b) }; label = b && b.tagName === 'LABEL' ? b : null; try { sessionStorage.setItem(KEY, JSON.stringify(last)); } catch (x) {}
  }, true);
  // a field that came to stand under his finger does not open the keyboard; a second tap in the field he is in stays his
  window.addEventListener('mousedown', function (e) { var b = at(e); if (e.detail && b && /^(INPUT|TEXTAREA|SELECT|LABEL)$/.test(b.tagName) && twice(e, b) && mark(b) !== last.m) stop(e); }, true);
  window.OnePress = { v: 24.1 };
})();
