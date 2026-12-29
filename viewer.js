/* The photo viewer. Any photo link inside .tiles, .e-gal or .e-media opens here instead of leaving
   the page. Close it with the Close button, the Esc key, or a click anywhere off the photo. Arrow keys and the two
   buttons move through the group. Without scripts the links still open the image.
   A container can set el.viewerItems = [{ full, alt, caption }] when it holds more photos than it shows. */
(function () {
  'use strict';
  var doc = document, dlg, pic, cap, count, prev, next, items = [], at = 0, from = null;
  var WHERE = '.tiles, .e-gal, .e-media';

  function button(cls, text, label) {
    var b = doc.createElement('button');
    b.type = 'button'; b.className = cls; b.textContent = text;
    if (label) b.setAttribute('aria-label', label);
    return b;
  }
  function build() {
    var bar = doc.createElement('div'), fig = doc.createElement('figure'), foot = doc.createElement('div'), close = button('pv-close', 'Close');
    dlg = doc.createElement('dialog'); dlg.className = 'pv'; dlg.setAttribute('aria-label', 'Photo');
    count = doc.createElement('span'); count.className = 'pv-n';
    bar.className = 'pv-bar'; bar.appendChild(count); bar.appendChild(close);
    pic = doc.createElement('img'); cap = doc.createElement('figcaption');
    fig.appendChild(pic); fig.appendChild(cap);
    prev = button('pv-go', 'Previous', 'Previous photo'); next = button('pv-go', 'Next', 'Next photo');
    foot.className = 'pv-foot'; foot.appendChild(prev); foot.appendChild(next);
    dlg.appendChild(bar); dlg.appendChild(fig); dlg.appendChild(foot);
    doc.body.appendChild(dlg);
    close.addEventListener('click', shut);
    prev.addEventListener('click', function () { show(at - 1); });
    next.addEventListener('click', function () { show(at + 1); });
    /* Everything that is not the photo, its caption or a button counts as outside. */
    dlg.addEventListener('click', function (ev) { if (!ev.target.closest('button, img, figcaption')) shut(); });
    dlg.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { ev.preventDefault(); shut(); }
      if (ev.key === 'ArrowLeft') show(at - 1);
      if (ev.key === 'ArrowRight') show(at + 1);
    });
    dlg.addEventListener('close', function () {
      doc.documentElement.classList.remove('pv-on');
      pic.removeAttribute('src');
      if (from && from.isConnected) from.focus({ preventScroll: true });
      from = null;
    });
  }
  function shut() { if (dlg.open) dlg.close(); }
  function show(n) {
    var it;
    at = (n + items.length) % items.length; it = items[at];
    pic.src = it.full; pic.alt = it.alt || ''; cap.textContent = it.caption || '';
    count.textContent = items.length > 1 ? (at + 1) + ' of ' + items.length : '';
    prev.hidden = next.hidden = items.length < 2;
  }
  doc.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href]'), box = a && (a.closest('.wall') || a.closest(WHERE)), n = 0;
    if (!box || !a.querySelector('img') || !/\.(webp|png|jpe?g)$/i.test(a.pathname)) return;
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || !window.HTMLDialogElement) return;
    ev.preventDefault();
    items = box.viewerItems || Array.prototype.filter.call(box.querySelectorAll('a[href]'), function (x) { return x.querySelector('img'); }).map(function (x) {
      var fig = x.closest('figure'), im = x.querySelector('img'), c = fig && fig.querySelector('figcaption');
      return { full: x.href, alt: im ? im.alt : '', caption: c ? c.textContent : '' };
    });
    items.forEach(function (it, i) { if (it.full === a.href) n = i; });
    if (!dlg) build();
    from = a; show(n);
    doc.documentElement.classList.add('pv-on');
    dlg.showModal();
  });
})();
