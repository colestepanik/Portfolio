/* A dropdown that opens and closes smoothly. Arriving with its address (competitions.html#valuation) brings it into view, then opens it.
   Without this file it is a normal dropdown the visitor clicks. */
(function () {
  'use strict';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  [].forEach.call(document.querySelectorAll('details.fold'), function (d) {
    var body = d.querySelector('.fold-in'), run = null, open = d.open;
    function set(to) {
      if (to === open) return; open = to;
      var from = d.open ? body.getBoundingClientRect().height : 0;
      if (run) run.cancel();
      d.open = true; d.classList.toggle('is-open', to);
      if (calm.matches || !body.animate) { d.open = to; return; }
      body.style.overflow = 'hidden';
      run = body.animate({ height: [from + 'px', (to ? body.scrollHeight : 0) + 'px'], opacity: to ? [.2, 1] : [1, 0] }, { duration: to ? 700 : 320, easing: 'cubic-bezier(.22, 1, .36, 1)' });
      run.onfinish = function () { run = null; body.style.overflow = ''; if (!open) d.open = false; };
    }
    d.classList.toggle('is-open', open);
    d.querySelector('summary').addEventListener('click', function (e) { e.preventDefault(); set(!open); });
    function arrive(wait) {
      var row = d.closest('[id]');
      if (!row || location.hash !== '#' + row.id) return;
      setTimeout(function () { row.scrollIntoView({ block: 'start', behavior: wait || calm.matches ? 'auto' : 'smooth' }); setTimeout(function () { set(true); }, 450); }, wait);
    }
    window.addEventListener('hashchange', function () { arrive(0); });
    if (document.readyState === 'complete') arrive(50); else window.addEventListener('load', function () { arrive(50); });
  });
})();
