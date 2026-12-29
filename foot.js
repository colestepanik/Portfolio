/* Moves the footer words to the left, slowly, in a loop. It stops while a pointer is on it, while a word has keyboard focus,
   when the visitor drags or presses pause, and off screen. With reduced motion, or the site's motion switched off, it stays a plain scrolling row. */
(function () {
  'use strict';
  var foot = document.querySelector('.foot'); if (!foot) return;
  var view = foot.querySelector('.foot-view'), row = foot.querySelector('.foot-row'), set = row.children[0], sw = foot.querySelector('.foot-sw');
  var SPEED = 22;                                   // pixels a second
  var still = false;
  try { still = localStorage.getItem('kbg-off') === '1'; } catch (e) {}
  if (still || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var x = 0, wide = 0, raf = 0, last = 0, over = false, held = false, focus = false, seen = false, paused = false;
  foot.classList.add('is-live');

  function fill() {                                 // enough copies that the row never runs out
    wide = set.getBoundingClientRect().width; if (!wide) return;
    var need = Math.ceil(view.clientWidth / wide) + 1;
    while (row.children.length > need) row.removeChild(row.lastChild);
    while (row.children.length < need) {
      var c = set.cloneNode(true); c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('a').forEach(function (a) { a.tabIndex = -1; });
      row.appendChild(c);
    }
    put();
  }
  function put() { x = ((x % wide) + wide) % wide; row.style.transform = 'translate3d(' + -x + 'px,0,0)'; }
  function moving() { return seen && !over && !held && !focus && !paused && !document.hidden; }
  function tick(now) {
    raf = 0;
    if (!moving()) { last = 0; return; }
    if (last) { x += SPEED * Math.min(100, now - last) / 1000; put(); }
    last = now; raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf && moving()) raf = requestAnimationFrame(tick); }

  view.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') over = true; });
  view.addEventListener('pointerleave', function () { over = false; kick(); });
  view.addEventListener('focusin', function (e) {
    if (held) return;                               // a mouse press, not the keyboard
    focus = true; view.scrollLeft = 0;              // keep the focused word in view
    x = Math.max(0, e.target.getBoundingClientRect().left - set.getBoundingClientRect().left - 32); put(); view.scrollLeft = 0;
  });
  view.addEventListener('focusout', function () { focus = false; kick(); });

  var startX = 0, startAt = 0, moved = false;       // drag or swipe
  view.addEventListener('pointerdown', function (e) { if (e.button) return; held = true; moved = false; startX = e.clientX; startAt = x; });
  addEventListener('pointermove', function (e) {
    if (!held) return;
    var d = e.clientX - startX;
    if (!moved && Math.abs(d) < 6) return;
    moved = true; foot.classList.add('is-drag'); x = startAt - d; put();
  });
  function drop() { if (!held) return; held = false; setTimeout(function () { foot.classList.remove('is-drag'); moved = false; }, 0); kick(); }
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  view.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  view.addEventListener('dragstart', function (e) { e.preventDefault(); });
  view.addEventListener('wheel', function (e) {     // sideways scroll on a trackpad
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); x += e.deltaX; put();
  }, { passive: false });

  sw.addEventListener('click', function () { paused = !paused; sw.setAttribute('aria-pressed', String(paused)); kick(); });
  document.addEventListener('visibilitychange', kick);
  new ResizeObserver(fill).observe(view); new ResizeObserver(fill).observe(set);
  new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; kick(); }).observe(view);
  fill();
})();
