/* Home page: picks which proof is showing, runs the slow rings, and copies the two addresses.
   Without this file the links and :target still open each proof. */
(function () {
  'use strict';
  var root = document.documentElement, wide = window.matchMedia('(min-width: 1000px)'), calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var items = [].slice.call(document.querySelectorAll('.list ol > li')), links = items.map(function (li) { return li.querySelector('h3 a'); });
  var now = items[0], proof = document.getElementById('proof');

  function paint() {
    items.forEach(function (li, i) {
      var on = li.classList.contains('on');
      links[i].setAttribute('aria-expanded', String(on));
      if (wide.matches && on) links[i].setAttribute('aria-current', 'true'); else links[i].removeAttribute('aria-current');
    });
  }
  /* Wide: one proof at a time. Narrow: each line opens and closes on its own, so nothing jumps. */
  function show(li, toggle) {
    if (wide.matches) items.forEach(function (x) { x.classList.toggle('on', x === li); });
    else li.classList.toggle('on', toggle ? undefined : true);
    now = li; paint(); place(li);
  }
  /* Wide: the open proof is set beside whatever part of the list is on screen, then stays put and scrolls with the page.
     The section is as tall as the tallest proof, so its size never changes between lines. */
  function card(li) { return li.querySelector('.card'); }
  function place(li, y) {
    if (!wide.matches) return;
    var box = proof.getBoundingClientRect(), top = y === undefined ? -box.top : y - box.top - window.pageYOffset;
    card(li).style.top = Math.round(Math.max(0, Math.min(top, box.height - card(li).offsetHeight))) + 'px';
  }
  function fit() {
    proof.style.minHeight = wide.matches ? Math.max.apply(null, items.map(function (li) { return card(li).offsetHeight; })) + 'px' : '';
    var c = card(now); if (wide.matches) c.style.top = Math.max(0, Math.min(parseFloat(c.style.top) || 0, proof.offsetHeight - c.offsetHeight)) + 'px';
  }
  function address(id) { try { history.replaceState(null, '', '#' + id); } catch (e) {} }
  function find(id) { return items.filter(function (x) { return x.id === id; })[0]; }
  /* Wide: the line lands a third of the way down, but never so far that the end of the section pushes its proof off the top. */
  function reach(li, behavior) {
    if (!wide.matches) { li.scrollIntoView({ behavior: behavior, block: 'start' }); return; }
    var y = window.pageYOffset, box = proof.getBoundingClientRect(), h = li.querySelector('.card').offsetHeight;
    var top = Math.min(li.getBoundingClientRect().top + y - window.innerHeight * .3, box.bottom + y - h);
    top = Math.max(box.top + y, top); place(li, Math.min(top, document.documentElement.scrollHeight - window.innerHeight)); window.scrollTo({ top: top, behavior: behavior });
  }
  function pace() { return calm.matches ? 'auto' : 'smooth'; }
  function go(li) { show(li); reach(li, pace()); }
  /* A tall proof opened near the end of the list: bring its top back into view. */
  function uncut(li) {
    if (!wide.matches) return;
    var top = li.querySelector('.card').getBoundingClientRect().top;
    if (top < -1) window.scrollBy({ top: top, behavior: pace() });
  }

  links.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault(); show(items[i], true); address(items[i].id); uncut(items[i]);
    });
    a.addEventListener('keydown', function (e) {
      var step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (!step || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var to = Math.max(0, Math.min(links.length - 1, i + step));
      e.preventDefault(); links[to].focus();
      if (wide.matches) { show(items[to]); address(items[to].id); uncut(items[to]); }
    });
  });
  /* An underlined word in the paragraph opens its line below */
  [].forEach.call(document.querySelectorAll('.short a, .pages a[href^="#"]'), function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      var id = a.getAttribute('href').slice(1), li = find(id); if (!li) return;
      e.preventDefault(); address(id); go(li); links[items.indexOf(li)].focus({ preventScroll: true });
    });
  });
  function fromAddress() { var li = find(location.hash.slice(1)); if (!li) return false; show(li); reach(li, 'auto'); return true; }
  window.addEventListener('hashchange', fromAddress);
  /* On load the browser jumps to the address by itself, a moment later. Correct it, unless the visitor has already started to scroll. */
  window.addEventListener('load', function () { if (location.hash) setTimeout(function () { var li = find(location.hash.slice(1)); if (li && !moved) reach(li, 'auto'); }, 0); });
  var moved = false; ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (t) { window.addEventListener(t, function () { moved = true; }, { once: true, passive: true }); });
  if (wide.addEventListener) wide.addEventListener('change', function () { if (wide.matches) show(now); else paint(); });
  root.classList.add('ready');
  if (window.ResizeObserver) { var sized = new ResizeObserver(fit); items.forEach(function (li) { sized.observe(card(li)); }); }
  window.addEventListener('resize', fit); fit();
  if (!fromAddress()) { if (wide.matches) show(items[0]); else paint(); }

  /* Copy buttons */
  var said = document.getElementById('said');
  [].forEach.call(document.querySelectorAll('.copy'), function (b) {
    var timer = 0;
    function done(ok) {
      b.textContent = ok ? 'Copied' : 'Press Ctrl+C'; b.classList.toggle('ok', ok);
      said.textContent = ''; setTimeout(function () { said.textContent = ok ? 'Copied ' + b.dataset.copy : 'Copy did not work'; }, 30);
      clearTimeout(timer); timer = setTimeout(function () { b.textContent = 'Copy'; b.classList.remove('ok'); }, 2000);
    }
    function old() {
      var t = document.createElement('textarea'), ok = false;
      t.value = b.dataset.copy; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;opacity:0';
      document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); b.focus();
      if (!ok) { var r = document.createRange(), s = getSelection(); r.selectNodeContents(b.parentNode.querySelector('a')); s.removeAllRanges(); s.addRange(r); }
      done(ok);
    }
    b.addEventListener('click', function () {
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(b.dataset.copy).then(function () { done(true); }, old); else old();
    });
  });

  /* Rings behind the name and paragraph, wide screens only. The button also holds the farm still. */
  var btn = document.getElementById('motion'), big = window.matchMedia('(min-width: 861px)'), rings = null, memory = false;
  var open = document.getElementById('open');
  /* The rings spread from the top right corner, whatever the shape of the window */
  function corner() { var w = open.clientWidth, h = open.clientHeight, m = Math.min(w, h); return [w / m, h / m]; }
  if (window.ResizeObserver) new ResizeObserver(function () { if (rings) rings.set({ center: corner() }); }).observe(open);
  function off() { try { return localStorage.getItem('kbg-off') === '1'; } catch (e) { return memory; } }
  function motion() {
    if (big.matches && !rings && window.RingsBG) rings = window.RingsBG.mount(open, { speed: .042, span: 1.33, inner: .05, brightness: .12, peak: .5, saturation: 0, tint: [.72, .86, 1], phase: .08, fade: .3, facet: .286, center: corner() });
    var still = off() || calm.matches;
    if (rings) { if (still || !big.matches) rings.pause(); else rings.resume(); }
    btn.hidden = calm.matches; btn.setAttribute('aria-checked', String(!still));
  }
  btn.addEventListener('click', function () {
    var o = !off(); memory = o;
    try { if (o) localStorage.setItem('kbg-off', '1'); else localStorage.removeItem('kbg-off'); } catch (e) {}
    if (window.RingsBG) window.RingsBG.refresh();
    motion();
  });
  if (calm.addEventListener) { calm.addEventListener('change', motion); big.addEventListener('change', motion); }
  motion();
})();
