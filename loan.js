/* One number drives the picture: the share of loans lost. CSS draws the blocks from --loss.
   A $100 million pool, so 1 percent lost is $1 million lost. Losses hit equity first, then C, then B, then A. */
(function () {
  var stack = document.getElementById('stack'), input = document.getElementById('loss');
  if (!stack || !input) return;

  var CLASSES = [                                   // bottom of the stack first
    { key: 'e', name: 'the equity', size: 5 },
    { key: 'c', name: 'class\u00a0C', size: 10 },
    { key: 'b', name: 'class\u00a0B', size: 15 },
    { key: 'a', name: 'class\u00a0A', size: 70 }
  ];
  var now = document.getElementById('now'), pct = document.getElementById('pct'), aloud = document.getElementById('aloud');
  var timer = 0;

  function split(loss) {
    var left = loss;
    return CLASSES.map(function (c) {
      var hit = Math.min(c.size, left); left -= hit;
      return { key: c.key, name: c.name, hit: hit, out: hit === c.size, share: Math.round(hit / c.size * 100) };
    });
  }

  /* \u00a0 keeps a class and its letter, or a loss and its number, on one line */
  function sentence(loss, rows) {
    var start = 'At ' + loss + '% lost, ';
    var out = rows.filter(function (r) { return r.out; });
    var part = rows.filter(function (r) { return r.hit && !r.out; })[0];
    if (!loss) return start + 'nobody loses anything.';
    if (!out.length) return start + part.name + ' loses\u00a0' + part.share + '%. Everyone else is paid in full.';
    if (out.length === 3) return part ? start + 'class\u00a0A loses\u00a0' + part.share + '%. Everyone below it is wiped out.'
                                      : start + 'only class\u00a0A is paid in full.';
    var gone = out.map(function (r) { return r.name; }).join(' and ') + (out.length > 1 ? ' are' : ' is') + ' wiped out';
    return part ? start + gone + (out.length > 1 ? ', and ' : ' and ') + part.name + ' loses\u00a0' + part.share + '%.'
                : start + gone + '. Everyone else is paid in full.';
  }

  function draw() {
    var loss = Number(input.value), rows = split(loss), line = sentence(loss, rows);
    stack.style.setProperty('--loss', loss);
    pct.textContent = loss + '%';
    now.textContent = line;
    input.setAttribute('aria-valuetext', loss + '% of the pool lost');
    rows.forEach(function (r) {
      var el = document.getElementById('s-' + r.key);
      // equity isn't owed a set amount, so it is never "paid in full"
      el.textContent = r.out ? 'Wiped out' : r.hit ? 'Loses ' + r.share + '%' : r.key === 'e' ? 'Untouched' : 'Paid in full';
      el.parentNode.classList.toggle('hit', r.hit > 0);
    });
    return line;
  }

  input.addEventListener('input', function () {
    var line = draw();
    clearTimeout(timer);                            // read the sentence out once, after the slider rests
    timer = setTimeout(function () { aloud.textContent = line; }, 900);
  });
  draw();                                           // a reload can bring back an old slider position
})();
