/* The Ownerhound clip. Plays only while it is on screen. The button, the site's motion switch and the
   "reduce motion" setting all hold it still. Without this file the browser's own controls show. */
(function () {
  'use strict';
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function off() { try { return localStorage.getItem('kbg-off') === '1'; } catch (e) { return false; } }
  [].forEach.call(document.querySelectorAll('.clip'), function (box) {
    var v = box.querySelector('video'), b = box.querySelector('button'), li = box.closest('.list ol > li'), near = false, choice = null;
    v.controls = false; b.hidden = false;
    function sync() {
      var want = choice === null ? !(calm.matches || off()) : choice;
      if (want && near && (!li || li.classList.contains('on'))) { var p = v.play(); if (p) p.catch(function () {}); } else v.pause();
    }
    function label() { b.setAttribute('aria-label', v.paused ? 'Play the clip' : 'Pause the clip'); b.classList.toggle('is-off', v.paused); }
    v.addEventListener('play', label); v.addEventListener('pause', label); label();
    var scr = box.querySelector('.ph-screen');      /* on the drawn phone, the status bar takes the color of the picture under it */
    if (scr) {
      var px = document.createElement('canvas'), cx = px.getContext('2d', { willReadFrequently: true }), t = 0; px.width = px.height = 1;
      var tint = function () {
        if (!cx || v.readyState < 2) return;
        try {
          cx.drawImage(v, 0, 0, 24, 6, 0, 0, 1, 1); var d = cx.getImageData(0, 0, 1, 1).data;
          scr.style.setProperty('--ph-bg', 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')');
          scr.style.setProperty('--ph-fg', .299 * d[0] + .587 * d[1] + .114 * d[2] > 150 ? '#0b0b0c' : '#fff');
        } catch (e) {}
      };
      v.addEventListener('play', function () { clearInterval(t); t = setInterval(tint, 200); }); v.addEventListener('pause', function () { clearInterval(t); });
    }
    b.addEventListener('click', function () { choice = v.paused; sync(); });
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { near = e[e.length - 1].isIntersecting; sync(); }).observe(box); else { near = true; sync(); }
    if (li) new MutationObserver(sync).observe(li, { attributes: true, attributeFilter: ['class'] });
  });
})();
