/* 2nd Brain guide: the hero background and the recall story drawn on it.
   The home page's dark rings, turned lower, starting outside a brain made of linked notes.
   The brain is points on two folded halves plus a cerebellum and stem, each joined to its nearest neighbors,
   with a few long links between brighter notes. Drawn on a 2D canvas, no library.

   The story, about 21 seconds, then again with the next assistant asking:
     type     the question types itself into a prompt box, Enter is pressed
     lift     the box shrinks and moves to the top
     search   a line drops from it and searches the notes until it reaches Contacts
     choose   the contacts show up and the highlight runs through them to John Doe
     read     README.md, then john-doe.md, each with a quick progress bar
     answer   the line carries it back up to the box
     share    the view pulls out: Claude, ChatGPT and Gemini all send up into the same notes

   Three versions of the middle part (?anim=a, b or c). The page uses a:
     a  Brain  the contacts are notes in the brain itself
     b  List   a contact list opens beside the brain
     c  Tree   the notes unfold as a folder tree in front of the brain
   Stops off screen, in a hidden tab, with the motion switch off, and under reduced motion (one still frame of the answer). */
(function () {
  'use strict';
  var KEY = 'kbg-off', host = document.getElementById('b-hero'), cv = document.getElementById('b3'), btn = document.getElementById('motion');
  var stage = document.getElementById('recall'), ctx = cv && cv.getContext('2d');
  if (!host || !ctx || !stage) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var rings = window.RingsBG && window.RingsBG.mount(host, { speed: .032, span: 1.4, brightness: .06, peak: .24, saturation: .7, fade: .1, facet: .22, grain: .03, tint: [1, 1, 1], center: [.9, 0], phase: parseFloat(new URLSearchParams(location.search).get('phase')) || .31 });   /* ?phase=0 to 1 holds a moment of the rings, for checks */

  /* Shape. x runs front to back, y up, z side to side. */
  var P = [], E = [], seen = {}, GOLD = Math.PI * (3 - Math.sqrt(5)), CORTEX = 430;
  function shell(n, f) {
    for (var i = 0; i < n; i++) {
      var y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * GOLD;
      f(Math.cos(a) * r, y, Math.sin(a) * r);
    }
  }
  shell(CORTEX, function (x, y, z) {
    var fold = 1 + .045 * Math.sin(9 * x + 4 * y) * Math.cos(8 * z - 3 * y), groove = Math.exp(-z * z * 60) * (y > -.2 ? .16 : .05);
    var k = fold - groove, py = y < 0 ? y * .62 : y * .86;
    P.push([x * 1.2 * k, py * k + .08 - .1 * x * x, z * .86 * k + (z < 0 ? -.035 : .035), 0]);
  });
  shell(70, function (x, y, z) { P.push([-.78 + x * .36, -.56 + y * .25, z * .5, 1]); });
  for (var s = 0; s < 18; s++) P.push([-.36 - s * .012 + .09 * Math.cos(s * 2.1), -.58 - s * .034, .09 * Math.sin(s * 2.1), 2]);

  function gap(p, q) { return Math.sqrt((p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2])); }
  function link(a, b, w) { var k = a < b ? a + '_' + b : b + '_' + a; if (a !== b && !seen[k]) { seen[k] = 1; E.push([a, b, w]); } }
  P.forEach(function (p, i) {
    P.map(function (q, j) { return [gap(p, q), j]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(1, 4).forEach(function (n) { link(i, n[1], 0); });
  });
  var hubs = [];
  for (var h = 12; h < CORTEX; h += 27) hubs.push(h);
  hubs.forEach(function (a, i) { P[a][3] = 3; link(a, hubs[(i + 5) % hubs.length], 1); if (i % 2) link(a, hubs[(i + 9) % hubs.length], 1); });

  /* Routes. Only short links count, so a path walks across the surface instead of jumping through the middle. */
  var NEAR = P.map(function () { return []; });
  function near(a, b) { var d = gap(P[a], P[b]); NEAR[a].push([b, d]); NEAR[b].push([a, d]); }
  E.forEach(function (e) { if (!e[2]) near(e[0], e[1]); });
  (function join() {                                   /* make sure every part can be reached */
    var got = {}, stack = [0], n = 0, best = null;
    while (stack.length) { var i = stack.pop(); if (got[i]) continue; got[i] = 1; n++; NEAR[i].forEach(function (m) { stack.push(m[0]); }); }
    if (n === P.length) return;
    P.forEach(function (p, a) { if (got[a]) P.forEach(function (q, b) { if (!got[b]) { var d = gap(p, q); if (!best || d < best[0]) best = [d, a, b]; } }); });
    link(best[1], best[2], 0); near(best[1], best[2]); join();
  })();
  function route(a, b) {
    var dist = P.map(function () { return Infinity; }), from = [], done = {}, i, u;
    dist[a] = 0;
    for (;;) {
      for (u = -1, i = 0; i < P.length; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || u === b) break;
      done[u] = 1;
      NEAR[u].forEach(function (m) { if (dist[u] + m[1] < dist[m[0]]) { dist[m[0]] = dist[u] + m[1]; from[m[0]] = u; } });
    }
    var out = [b]; while (out[0] !== a) out.unshift(from[out[0]]);
    return out;
  }

  /* The camera's resting angle, and the notes picked by where they sit on screen at that angle. */
  var REST = .55, TC = Math.cos(.2), TS = Math.sin(.2);
  function view(p, turn) {
    var c = Math.cos(turn), n = Math.sin(turn), z0 = p[2] * c - p[0] * n;
    return [p[0] * c + p[2] * n, p[1] * TC + z0 * TS, z0 * TC - p[1] * TS];
  }
  var taken = {};
  function pick(x, y, back) {
    var best = -1, bd = 9;
    for (var i = 0; i < CORTEX; i++) {
      var v = view(P[i], REST), d = Math.hypot(v[0] - x, v[1] - y);
      if (!taken[i] && (back ? v[2] < -.2 : v[2] > .12) && d < bd) { bd = d; best = i; }
    }
    taken[best] = 1; return best;
  }
  var STEM = P.length - 1, top = pick(-.12, .82), bend = pick(-.42, .3), contacts = pick(.02, .24), john = pick(.46, .04);
  var DOWN = route(top, bend).concat(route(bend, contacts).slice(1)), LAST = route(contacts, john);
  var PARTS = [{ text: 'Contacts', n: contacts }, { text: 'Work', n: pick(-.8, .12) }, { text: 'School', n: pick(.86, -.12) }, { text: 'Projects', n: pick(.2, .3, true) }, { text: 'Daily log', n: pick(-.1, -.36) }];
  var PEOPLE = [['Nadia Osei', -.2, .52], ['Tom Reyes', .32, .6], ['Priya Nair', .66, .36], ['Owen Clarke', -.4, .06], ['Mei Tanaka', .06, -.14]].map(function (d) { return { text: d[0], n: pick(d[1], d[2]) }; });
  PEOPLE.push({ text: 'John Doe', n: john });
  var PROBES = [route(top, PARTS[1].n), route(bend, PARTS[4].n), route(top, PEOPLE[2].n)];     /* the wrong turns it tries while searching */
  var FEED = [route(STEM, PARTS[1].n), route(STEM, contacts), route(STEM, PARTS[2].n)];        /* where each assistant's notes go at the end */
  /* Each note belongs to the part it sits closest to. */
  var OF = P.map(function (p) { var b = 0, bd = 9; PARTS.forEach(function (q, i) { var d = gap(p, P[q.n]); if (d < bd) { bd = d; b = i; } }); return b; });

  /* Words over the canvas. */
  function $(id) { return document.getElementById(id); }
  function make(cls, text) { var el = document.createElement('span'); el.className = 'rc-tag ' + cls; el.textContent = text; el.setAttribute('aria-hidden', 'true'); stage.appendChild(el); return el; }
  PARTS.concat(PEOPLE).forEach(function (q) { q.el = make(PARTS.indexOf(q) < 0 ? '' : 'part', q.text); });
  var ROOT = { el: make('leaf', '2nd Brain') };
  var FOLDERS = ['Work', 'School', 'Contacts', 'Projects', 'Daily log'].map(function (s) { return { el: make('leaf', s) }; });
  var LEAVES = ['Nadia', 'Tom', 'Priya', 'John Doe', 'Owen'].map(function (s) { return { el: make('leaf', s) }; });
  var box = $('rc-box'), typed = $('rc-typed'), rest = $('rc-rest'), enter = $('rc-enter'), ans = $('rc-ans'), file = $('rc-file'), list = $('rc-list'), cap = $('rc-cap'), found = $('rc-found');
  var rows = [].slice.call(list.querySelectorAll('li')), bars = [].slice.call(file.querySelectorAll('.rc-bar i')), states = [].slice.call(file.querySelectorAll('.rc-state'));
  var ais = [].slice.call(stage.querySelectorAll('.rc-ai')), marks = [].slice.call(box.querySelectorAll('.rc-mark img')), who = 0;
  var ASK = 'When was the last time I talked to John Doe?';

  var T = { type: .5, typed: 2.1, enter: 2.3, lift: 2.55, up: 3.35, drop: 3.25, found: 5.5, open: 5.6, run: 5.95, chosen: 7.4, read: 7.9, one: 8.5, two: 9.3, back: 9.5, answer: 10.3, out: 13, share: 13.9, end: 21.3 }, STILL = 12.2;
  var SAY = [[0, 'Ask any AI you use.'], [T.drop, 'It searches your notes.'], [T.found, 'It opens your contacts. Made-up names.'], [T.chosen, 'It finds John Doe.'], [T.read, 'It reads the files.'], [T.answer, 'You get the answer.'], [T.out + .5, 'They all share the same notes.']];

  var q0 = new URLSearchParams(location.search), mode = /^[abc]$/.test(q0.get('anim') || '') ? q0.get('anim') : 'a';
  /* On the Projects page a pointer comes in and clicks the box first. It takes .75 seconds and ends as the typing starts. */
  var point = $('rc-point'), START = point ? T.type - .75 : 0;
  var W = 0, H = 0, sx = 0, sy = 0, sw = 0, sh = 0, bw = 0, bh = 0, ax = 0, ay = 0, ah = 0, cx = 0, cy = 0, R = 0, small = .8, ports = [], fw = 0, fh = 0, lw = 0, lh = 0;
  var st = START, last = 0, raf = 0, seenNow = true, said = '', shown = -1;
  var Q = P.map(function () { return [0, 0, 0]; });
  function off() { var o = false; try { o = localStorage.getItem(KEY) === '1'; } catch (e) { o = !!btn && btn.dataset.off === '1'; } return o || reduce.matches; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(a, b) { var v = clamp((st - a) / (b - a)); return v * v * (3 - 2 * v); }
  function during(a, b, f) { return ease(a, a + f) * (1 - ease(b - f, b)); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function size() {
    var r = host.getBoundingClientRect(), g = stage.getBoundingClientRect(), d = Math.min(1.5, window.devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
    sx = g.left - r.left; sy = g.top - r.top; sw = g.width; sh = g.height;
    bw = box.offsetWidth; bh = box.offsetHeight; small = sw < 420 ? .84 : .78;
    var foot = $('rc-foot');
    ay = bh * small + 58; ah = foot.offsetTop - 14 - ay;              /* the space between the small box and the row at the bottom */
    R = Math.min(sw * .4, ah * .42); cx = sx + sw / 2; cy = sy + ay + R * .97;
    /* The rings share the brain's center and start outside it, clear of it even when the view moves in. */
    if (rings) { var half = Math.min(W, H); rings.set({ center: [(cx * 2 - W) / half, (H - cy * 2) / half], inner: R * 1.55 * 2 / half }); }
    ports = ais.map(function (el) { return [sx + foot.offsetLeft - foot.offsetWidth / 2 + el.offsetLeft + el.offsetWidth / 2, sy + foot.offsetTop + el.offsetTop]; });
    fw = file.offsetWidth; fh = file.offsetHeight; lw = list.offsetWidth; lh = list.offsetHeight;
    [ROOT].concat(FOLDERS, LEAVES, PARTS, PEOPLE).forEach(function (q) { q.w = q.el.offsetWidth; q.h = q.el.offsetHeight; });
    spread([ROOT], .02); spread(FOLDERS, .24); spread(LEAVES, .48);
  }
  function spread(row, at) {                            /* a level of the tree: even gaps between the words */
    var total = row.reduce(function (n, q) { return n + q.w; }, 0), space = Math.min(26, (sw - total) / Math.max(1, row.length - 1)), x = (sw - total - space * (row.length - 1)) / 2;
    row.forEach(function (q) { q.x = x + q.w / 2; q.y = ay + ah * at; x += q.w + space; });
  }
  function show(el, a) { el.style.opacity = a.toFixed(3); el.style.visibility = a < .01 ? 'hidden' : 'visible'; }
  function move(el, x, y, s) { el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' + (s ? ' scale(' + s.toFixed(4) + ')' : ''); }
  function tag(q, a) { if (a > .005) { var p = Q[q.n]; move(q.el, Math.max(0, Math.min(sw - q.w, p[0] - sx + 10)), p[1] - sy - q.h / 2); } show(q.el, a); }
  function leaf(q, a) { if (a > .005) move(q.el, q.x - q.w / 2, q.y + (1 - a) * -8); show(q.el, a); }
  function along(pts, f) {                              /* the line up to a share of its length, and its tip */
    var total = 0, seg = [], i, out = [pts[0]];
    for (i = 1; i < pts.length; i++) total += seg[i] = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    var left = clamp(f) * total;
    for (i = 1; i < pts.length; i++) {
      if (seg[i] >= left) { var k = seg[i] ? left / seg[i] : 0; out.push([mix(pts[i - 1][0], pts[i][0], k), mix(pts[i - 1][1], pts[i][1], k)]); break; }
      left -= seg[i]; out.push(pts[i]);
    }
    return out;
  }
  function stroke(pts, w, a) { if (a < .01 || pts.length < 2) return; ctx.strokeStyle = 'rgba(138,180,255,' + a.toFixed(3) + ')'; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke(); }
  function dot(p, r, a) {
    ctx.fillStyle = 'rgba(138,180,255,' + (a * .22).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p[0], p[1], r * 2.6, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(214,228,255,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.2832); ctx.fill();
  }
  function pts(ids) { return ids.map(function (n) { return Q[n]; }); }
  function curve(p, q) { var out = []; for (var i = 0; i <= 14; i++) { var k = i / 14, u = 1 - k; out.push([u * u * p[0] + 2 * u * k * q[0] + k * k * q[0], u * u * p[1] + 2 * u * k * mix(p[1], q[1], .35) + k * k * q[1]]); } return out; }

  function brain(turn, zoom, fx, fy, vis, all) {
    var i, a, b, z, v, k;
    for (i = 0; i < P.length; i++) {
      v = view(P[i], turn); k = 4 / (4 - v[2]) * R * zoom;
      Q[i][0] = cx + v[0] * k + fx; Q[i][1] = cy - v[1] * k + fy; Q[i][2] = clamp((v[2] + 1.2) / 2.4);
    }
    ctx.lineWidth = 1;
    for (i = 0; i < E.length; i++) {
      a = Q[E[i][0]]; b = Q[E[i][1]]; z = (a[2] + b[2]) / 2;
      var same = OF[E[i][0]] === OF[E[i][1]], up = same ? all : 0, cut = same ? 1 : 1 - .75 * all;
      ctx.strokeStyle = E[i][2] ? 'rgba(138,180,255,' + ((.05 + .17 * z) * vis * (1 - .7 * all)).toFixed(3) + ')'
        : 'rgba(205,212,228,' + (((.025 + .2 * z * z) * vis + up * .22 * z * z) * cut).toFixed(3) + ')';
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    for (i = 0; i < P.length; i++) {
      a = Q[i]; z = a[2]; var hub = P[i][3] === 3;
      ctx.fillStyle = hub ? 'rgba(138,180,255,' + ((.22 + .5 * z) * vis).toFixed(3) + ')' : 'rgba(225,230,240,' + ((.06 + .36 * z * z) * vis + all * .16 * z).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(a[0], a[1], (hub ? 2.6 : 1.1 + all * .4) * (.7 + .6 * z), 0, 6.2832); ctx.fill();
    }
  }

  function draw() {
    var fade = 1 - ease(T.end - .7, T.end), all = ease(T.share, T.share + 1) * fade, near1 = ease(4.4, 6) * (1 - ease(T.out, T.share)), lit = 1 - ease(T.out, T.out + .8);
    var turn = REST + 6.2832 * ease(T.share, T.end - .2), tree = mode === 'c' ? ease(T.lift + .4, T.drop + .3) * (1 - ease(T.out, T.share)) : 0;
    var vis = mix(.4, 1, ease(T.lift, T.drop + .4)) * (1 - .45 * near1) * (1 - .72 * tree);
    var zoom = 1, fx = 0, fy = 0, i;
    if (mode === 'a') zoom = 1 + .3 * near1;
    if (mode === 'b') { zoom = 1 + .12 * near1; fx = -sw * (sw < 420 ? .1 : .16) * near1; }
    if (mode === 'a') { var c = view(P[contacts], turn); fx = -c[0] * R * .3 * near1 - sw * .06 * near1; fy = c[1] * R * .3 * near1; }
    ctx.clearRect(0, 0, W, H); brain(turn, zoom, fx, fy, vis, all);

    /* The prompt box: large in the middle while it types, then small at the top. */
    var up = ease(T.lift, T.up), n = Math.round(ASK.length * clamp((st - T.type) / (T.typed - T.type))), s = mix(1, small, up), press = during(T.enter - .08, T.enter + .2, .1);
    if (n !== shown) { shown = n; typed.textContent = ASK.slice(0, n); rest.textContent = ASK.slice(n); }
    move(box, (sw - bw * s) / 2, mix(sh * .4 - bh / 2, 0, up), s * (1 - .015 * press));
    show(box, ease(START, START + (point ? .2 : .4)) * (1 - ease(T.out, T.out + .7)));
    if (point) {
      var go = ease(START, START + .56), hit = during(START + .56, START + .75, .07);
      move(point, mix(sw * .94, (sw - bw) / 2 + 66, go), mix(sh * .84, sh * .4 + 2, go) + Math.sin(go * Math.PI) * sh * .05, 1 - .16 * hit);
      show(point, ease(START, START + .1) * (1 - ease(T.type + .25, T.type + .5)));
      box.classList.toggle('picked', st > START + .6 && st < T.lift);
    }
    box.classList.toggle('typing', st < T.enter && st > START + .6); enter.classList.toggle('down', st > T.enter - .06 && st < T.lift + .1);
    marks.forEach(function (m, k) { m.style.opacity = k === who ? 1 : 0; });
    var port = [cx, sy + bh * small];
    if (ans.offsetParent !== null) move(ans, (sw - ans.offsetWidth) / 2, bh * small + 8);
    show(ans, ease(T.answer, T.answer + .35) * (1 - ease(T.out, T.out + .7)));

    /* The search: down to Contacts, then on to John Doe. */
    var opened = during(T.open, T.out + .6, .35), k = clamp((st - T.run) / (T.chosen - T.run)), main, more, hop, names, j;
    var got = st >= T.chosen, card = during(T.read - .2, T.out + .6, .35), fx0, fy0, d;
    if (mode === 'c') {
      var F = FOLDERS[2], J = LEAVES[3], at = function (q, low) { return [sx + q.x, sy + q.y + (low ? q.h : 0)]; }, elbow = function (p, q) { var m = (p[1] + q[1]) / 2; return [p, [p[0], m], [q[0], m], q]; };
      var gone = 1 - ease(T.out, T.out + .7), w1 = ease(T.drop + .5, T.drop + 1), order = [0, 4, 1, 3, 2], lk = clamp((st - T.drop - .9) / (T.found - T.drop - .9));
      main = [port, at(ROOT)]; more = elbow(at(ROOT, 1), at(F)).concat(elbow(at(F, 1), at(J)));
      ctx.lineWidth = 1;
      FOLDERS.forEach(function (q) { dim(elbow(at(ROOT, 1), at(q)), w1 * gone); leaf(q, w1 * gone); });
      LEAVES.forEach(function (q) { dim(elbow(at(F, 1), at(q)), opened); leaf(q, opened); });
      leaf(ROOT, ease(T.drop + .1, T.drop + .5) * gone);
      stroke(along(main, clamp((st - T.drop) / .5)), 2.2, .95 * lit * (st > T.drop ? 1 : 0));
      hop = order[Math.min(4, Math.floor(lk * 5))];
      FOLDERS.forEach(function (q, m) { var here = st > T.drop + .9 && (st < T.found ? m === hop : m === 2); q.el.classList.toggle('hop', here && st < T.found); q.el.classList.toggle('hot', here && st >= T.found); if (here && m !== 2) stroke(elbow(at(ROOT, 1), at(q)), 1.8, .8); });
      if (st >= T.found - .3) stroke(along(elbow(at(ROOT, 1), at(F)), clamp((st - T.found + .3) / .3)), 2.2, .95 * lit);
      if (got) stroke(along(elbow(at(F, 1), at(J)), clamp((st - T.chosen) / .3)), 2.2, .95 * lit);
      names = LEAVES; j = 3;
      fx0 = clamp((J.x - fw / 2) / Math.max(1, sw - fw)) * (sw - fw); fy0 = Math.min(ay + ah - fh, J.y + J.h + 26);
      if (card > .01) stroke([at(J, 1), [sx + J.x, sy + fy0]], 1.2, .7 * card);
      main = main.concat(more);
    } else {
      main = [port].concat(pts(DOWN)); more = pts(LAST);
      var pr = clamp((st - T.drop - .5) / 1.4), pa = .5 * during(T.drop + .4, T.found + .3, .3);
      if (st > T.drop) {
        PROBES.forEach(function (r, m) { var g = clamp(pr * 1.25 - m * .12), l = along(pts(r), g); stroke(l, 1.4, pa); if (g > 0 && g < 1) dot(l[l.length - 1], 2, pa); });
        d = clamp((st - T.drop) / (T.found - T.drop)); var l0 = along(main, d); stroke(l0, 2.2, .95 * lit); if (d < 1) dot(l0[l0.length - 1], 3.4, 1);
        if (d === 1) dot(Q[contacts], 4.6, lit);
      }
      names = mode === 'a' ? PEOPLE : rows; j = mode === 'a' ? 5 : 4;
      if (mode === 'a') {
        PEOPLE.forEach(function (q, m) { stroke([Q[contacts], Q[q.n]], 1, (m === 5 ? .3 : .3 * (got ? .4 : 1)) * opened); tag(q, opened * (got && m !== 5 ? .45 : 1)); });
        if (got) { stroke(along(more, clamp((st - T.chosen) / .35)), 2.2, .95 * lit); dot(Q[john], 4.6, lit); }
        main = main.concat(more.slice(1));
        fx0 = sw - fw; var low = Q[john][1]; main.forEach(function (p) { if (p[0] - sx > fx0 - 12) low = Math.max(low, p[1]); });
        PEOPLE.forEach(function (q) { if (q !== PEOPLE[5] && Q[q.n][0] - sx + q.w > fx0) low = Math.max(low, Q[q.n][1]); });
        fy0 = Math.min(ay + ah - fh, low - sy + 24);
        if (card > .01) stroke([Q[john], [Math.min(sx + sw - 14, Q[john][0]), sy + fy0]], 1.2, .7 * card);
      } else {
        var px = sw - lw, py = Math.max(ay, Math.min(ay + ah - lh, Q[contacts][1] - sy - 18)), ga = opened * (1 - ease(T.read - .35, T.read)), hold = Math.max(ga, card), under = Q[contacts][0] - sx + 24 > sw - Math.max(lw, fw);
        if (under) py = Math.min(ay + ah - lh, Q[contacts][1] - sy + 24);
        var join = under ? [sx + Math.max(sw - fw, sw - lw) + 16, sy + py] : [sx + px, sy + py + 18];
        move(list, px, py + (1 - opened) * 8); show(list, ga);
        stroke([Q[contacts], join], 1.6, .8 * hold); fx0 = sw - fw; fy0 = py;
        main.push(join);
      }
    }
    if (mode !== 'b') show(list, 0);
    if (mode !== 'a') PEOPLE.forEach(function (q) { show(q.el, 0); });
    if (mode !== 'c') [ROOT].concat(FOLDERS, LEAVES).forEach(function (q) { show(q.el, 0); });
    hop = Math.min(j, Math.floor(k * (j + 1)));
    names.forEach(function (q, m) { var el = q.el || q; el.classList.toggle('hop', st > T.run && !got && m === hop); el.classList.toggle('hot', got && m === j); });

    /* Reading, then the answer goes back up the line. */
    file.classList.toggle('named', mode === 'b'); move(file, fx0, fy0); show(file, card);
    [[T.read, T.one], [T.one + .1, T.two]].forEach(function (r, m) {
      var v = clamp((st - r[0]) / (r[1] - r[0])), word = v >= 1 ? 'read' : v > 0 ? 'reading' : '';
      bars[m].style.transform = 'scaleX(' + v.toFixed(3) + ')'; if (states[m].textContent !== word) states[m].textContent = word;
    });
    show(found, ease(T.two, T.two + .25) * card);
    if (st > T.back && st < T.answer) { var bk = along(main, 1 - (st - T.back) / (T.answer - T.back)); dot(bk[bk.length - 1], 4, 1); }

    /* Every assistant, up into the same notes. */
    ais.forEach(function (el, m) {
      var a = ease(T.share - .3 + m * .18, T.share + .3 + m * .18) * fade; show(el, a); el.style.transform = 'translateY(' + ((1 - a) * 14).toFixed(1) + 'px)';
      if (a < .02) return;
      var w0 = curve(ports[m], Q[STEM]), f0 = w0.concat(pts(FEED[m])); stroke(w0, 1.3, .5 * a);
      for (var c0 = 0; c0 < 3; c0++) { var g = ((st - T.share) * .4 + m * .13 + c0 / 3) % 1, l = along(f0, g); if (st - T.share > (c0 / 3 + m * .13) || g < .4) dot(l[l.length - 1], 2.6, a * Math.min(1, (1 - g) * 6)); }
    });
    /* As the brain turns, a name fades while it passes behind another one. */
    PARTS.forEach(function (q, m) {
      var on = all * clamp((Q[q.n][2] - .42) * 5), me = Q[q.n];
      PARTS.forEach(function (o) { var p = Q[o.n]; if (o !== q && p[2] > me[2] && p[2] > .42 && p[0] < me[0] + q.w + 8 && me[0] < p[0] + o.w + 8) on *= clamp((Math.abs(p[1] - me[1]) - 18) / 12); });
      if (!m && mode !== 'c') on = Math.max(on, during(T.found - .1, T.out + .6, .3));
      tag(q, on);
      if (!m && mode === 'b' && st < T.share) move(q.el, me[0] - sx - q.w / 2, me[1] - sy - q.h - 8);   /* above the note, clear of the list */
    });
    var line = SAY[0][1]; SAY.forEach(function (l) { if (st >= l[0]) line = l[1]; });
    if (line !== said) { said = line; cap.textContent = line; }
  }
  function dim(p, a) { if (a < .01) return; ctx.strokeStyle = 'rgba(205,212,228,' + (.3 * a).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.beginPath(); p.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke(); }

  function tick(now) {
    raf = 0;
    if (last && now - last < 30) { raf = requestAnimationFrame(tick); return; }   /* about 30 frames a second is plenty at this pace */
    st += (last ? Math.min(100, now - last) : 16) / 1000; last = now;
    if (st >= T.end) { st = START; who = (who + 1) % ais.length; }
    draw(); if (on()) raf = requestAnimationFrame(tick); else last = 0;
  }
  function on() { return seenNow && !document.hidden && !off(); }
  function kick() {
    var o = off();
    if (btn) { btn.setAttribute('aria-checked', String(!o)); btn.lastElementChild.textContent = o ? 'off' : 'on'; btn.disabled = reduce.matches; }
    if (rings) { if (o) rings.pause(); else rings.resume(); }
    if (on()) { if (!raf) raf = requestAnimationFrame(tick); } else { if (o) st = STILL; draw(); }
  }
  if (btn) btn.addEventListener('click', function () { var o = !off(); btn.dataset.off = o ? '1' : ''; try { localStorage.setItem(KEY, o ? '1' : ''); } catch (e) {} if (!o) st = START; kick(); });

  /* Switch versions, or play it again. */
  var picks = [].slice.call(host.querySelectorAll('[data-anim]'));
  function mark() { picks.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.anim === mode)); }); }
  picks.forEach(function (b) { b.addEventListener('click', function () { mode = b.dataset.anim; mark(); st = 0; var u = new URL(location.href); u.searchParams.set('anim', mode); history.replaceState(null, '', u); kick(); }); });
  var again = $('rc-again'); if (again) again.addEventListener('click', function () { st = 0; kick(); });
  mark();

  if (point) seenNow = false;                          /* wait until a good part of it is on screen, so the pointer is seen */
  new IntersectionObserver(function (es) { seenNow = es[es.length - 1].isIntersecting; kick(); }, { threshold: point ? .45 : 0 }).observe(point ? stage : host);
  new ResizeObserver(function () { size(); draw(); }).observe(host);
  document.addEventListener('visibilitychange', kick);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { size(); draw(); });
  /* For screenshots and checks: jump to a moment and hold it, ?story=12 */
  var hold = parseFloat(q0.get('story'));
  if (hold >= 0) { on = function () { return false; }; off = function () { return false; }; st = hold; }
  size(); draw(); kick();
})();
