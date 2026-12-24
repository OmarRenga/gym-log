/* One press does one thing (24/12/2026, faults 373 and 374). On version 22 a second tap in the same place took a set off again, ticked a set of the exercise that had moved
   there, or pressed the set under "Cancel" and "Skip".
   The rule here: within 0.6 seconds and 12 pixels of the last press, nothing more is taken, whatever stands there now: the same button, another one, the dark edge, a link, a
   field. A third press counts from the second. Taken as often as he likes: the keys of the number pad, its plus and minus, the plus and minus beside a set, and 15 seconds
   more or less of rest, as long as it is the same button; and a field he is typing in.
   This is stricter than the app's own copy (app/public/doublepress.js), which lets the same button be pressed twice: here that would take a set off again.
   The last press is remembered over a page change (Gym to Food, a reload), because the second tap can land on the next page.
   A button that slides under his finger while it is down is not pressed. Keys and presses made by a program are left alone. First script of index.html and food.html. */
(function () {
  'use strict';
  var CAN = 'button,a,summary,input,select,textarea,label,[data-close],[data-veil]', AGAIN = '[data-key],[data-step],[data-pm],[data-rest]:not([data-rest="skip"])', KEY = 'gym-press', GAP = 600, NEAR = 12;
  var down = null, last = null, zero = window.performance && performance.timeOrigin || Date.now() - (window.performance ? performance.now() : 0);
  try { last = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
  var at = function (t) { return t && t.closest ? t.closest(CAN) : null; }, field = function (b) { return !!b && (/^(TEXTAREA|SELECT)$/.test(b.tagName) || (b.tagName === 'INPUT' && !/^(button|submit|checkbox|radio|file)$/.test(b.type))); };
  var marks = function (b) { return b ? b.tagName + '|' + b.id + '|' + Object.keys(b.dataset).sort().map(function (k) { return k + '=' + b.dataset[k]; }).join('|') : ''; };
  var note = function (p) { last = { x: p.x, y: p.y, t: p.t, m: p.m }; try { sessionStorage.setItem(KEY, JSON.stringify(last)); } catch (e) {} };
  var stop = function (e) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); };
  window.addEventListener('pointerdown', function (e) {
    if (!e.isTrusted || !e.isPrimary || e.button) return;
    var b = at(e.target), p = { el: b, m: marks(b), x: e.clientX, y: e.clientY, t: zero + e.timeStamp, typing: field(document.activeElement) }, gap = last ? p.t - last.t : -1;
    p.off = gap >= 0 && gap < GAP && Math.abs(p.x - last.x) <= NEAR && Math.abs(p.y - last.y) <= NEAR && !(b && p.m === last.m && (b.matches(AGAIN) || (field(b) && b === document.activeElement)));
    down = p; if (p.off) { note(p); e.stopImmediatePropagation(); }
  }, true);
  window.addEventListener('pointercancel', function () { down = null; }, true);   // the finger scrolls: no press
  // a tap beside a field closes the keyboard and moves the page, also where nothing can be pressed and no click comes
  window.addEventListener('pointerup', function (e) { if (e.isTrusted && down && !down.off && down.typing) note(down); }, true);
  window.addEventListener('mousedown', function (e) { if (e.isTrusted && !e.button && down && down.off) stop(e); }, true);
  window.addEventListener('click', function (e) {
    if (!e.isTrusted || !e.detail || !down) return; var b = at(e.target);
    if (down.off || (b && b !== down.el && !(down.el && down.el.control === b) && marks(b) !== down.m)) return stop(e);
    note(down);
  }, true);
  window.OnePress = { v: 23 };
})();
