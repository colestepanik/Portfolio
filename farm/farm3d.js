/* The farm in 3D: the aerial photo laid over the land, cut out along the property line.
   Fills every [data-farm-map] stage. Plain script, no library. One full turn takes 45 seconds. Nothing to drag.
   It holds still off screen, under reduced motion, and when the #motion button is off. ?yaw=DEGREES holds one angle, for screenshots. */
(function () {
  'use strict';
  var F = window.FARM; if (!F) return;
  var HERE = (document.currentScript && document.currentScript.src) || '';
  var params = new URLSearchParams(location.search), reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var TURN = 45;           /* seconds for one full turn */
  var RISE = 5;            /* the land is nearly flat, so height is drawn five times taller */
  var BASE = -26;          /* bottom of the cut block, metres after the stretch */
  var TILT = 50 * Math.PI / 180, SE = Math.sin(TILT), CE = Math.cos(TILT);
  var NX = F.nx, NY = F.ny, W1 = NX + 1, N = W1 * (NY + 1);

  /* cells */
  var z = [], wx = [], wy = [], i, j;
  for (j = 0; j <= NY; j++) for (i = 0; i <= NX; i++) {
    var n = j * W1 + i;
    z.push(parseInt(F.height.substr(n * 2, 2), 36) / 100 * RISE);
    wx.push(F.x0 + i * F.step); wy.push(F.y0 - j * F.step);
  }
  function cell(x, y) {
    return Math.max(0, Math.min(NY, Math.round((F.y0 - y) / F.step))) * W1 + Math.max(0, Math.min(NX, Math.round((x - F.x0) / F.step)));
  }
  var edge = [];           /* the outline, cut into short steps so it follows the land */
  F.outline.forEach(function (a, k) {
    var b = F.outline[(k + 1) % F.outline.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(d / 8));
    for (var s = 0; s < m; s++) { var x = a[0] + (b[0] - a[0]) * s / m, y = a[1] + (b[1] - a[1]) * s / m; edge.push([x, y, z[cell(x, y)]]); }
  });
  /* how much room the block takes at one angle, so it can sit in the middle and always fit */
  function extent(yaw) {
    var a = 1e9, b = -1e9, c = 1e9, d = -1e9, co = Math.cos(yaw), si = Math.sin(yaw);
    edge.forEach(function (p) {
      var x = p[0] * co - p[1] * si, y = (p[0] * si + p[1] * co) * SE;
      a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y + BASE * CE); d = Math.max(d, y + p[2] * CE);
    });
    return { x: (a + b) / 2, y: (c + d) / 2, w: b - a, h: d - c };
  }
  var MW = 0, MH = 0; for (var turn = 0; turn < 72; turn++) { var ex = extent(turn * Math.PI / 36); MW = Math.max(MW, ex.w); MH = Math.max(MH, ex.h); }

  /* ------------------------------------------------------------------ WebGL: the land as a cut block */
  function land(canvas, ready) {
    var gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false });
    if (!gl) return null;
    function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec3 p;attribute vec3 u;uniform vec4 r;uniform vec4 s;uniform float o;varying vec3 v;void main(){float x=p.x*r.x-p.y*r.y;float y=p.x*r.y+p.y*r.x;gl_Position=vec4((x+o)*s.x,(y*r.z+p.z*r.w+s.w)*s.y,(y*r.w-p.z*r.z)*s.z,1.);v=u;}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 v;uniform sampler2D t;void main(){if(v.z>.5){gl_FragColor=vec4(mix(vec3(.055,.06,.075),vec3(.14,.16,.2),v.x),1.);return;}vec4 c=texture2D(t,v.xy);if(c.a<.5)discard;gl_FragColor=vec4(c.rgb,1.);}'));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    var d = [], ix = [], i, j;
    for (i = 0; i < N; i++) d.push(wx[i], wy[i], z[i], (i % W1) / NX, Math.floor(i / W1) / NY, 0);
    for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) { var a = j * W1 + i; ix.push(a, a + 1, a + W1, a + 1, a + W1 + 1, a + W1); }
    edge.forEach(function (p, k) {
      var q = edge[(k + 1) % edge.length], b = d.length / 6;
      d.push(p[0], p[1], p[2], 1, 0, 1, q[0], q[1], q[2], 1, 0, 1, p[0], p[1], BASE, 0, 0, 1, q[0], q[1], BASE, 0, 0, 1);
      ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    ['p', 'u'].forEach(function (nm, k) { var l = gl.getAttribLocation(pr, nm); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, k * 12); });
    var ur = gl.getUniformLocation(pr, 'r'), us = gl.getUniformLocation(pr, 's'), uo = gl.getUniformLocation(pr, 'o'), tex = {};
    gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
    return {
      /* a texture loads the first time its look is shown */
      need: function (name) {
        if (tex[name]) return;
        var t = tex[name] = { t: gl.createTexture(), ok: false }, im = new Image();
        im.onload = function () {
          gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
          [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
          t.ok = true; ready();
        };
        im.src = new URL(name + '.webp', HERE || location.href).href;
      },
      draw: function (name, yaw, k, w, h, ox, oy) {
        gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        if (!name || !tex[name] || !tex[name].ok) return;
        gl.bindTexture(gl.TEXTURE_2D, tex[name].t);
        gl.uniform4f(ur, Math.cos(yaw), Math.sin(yaw), SE, CE); gl.uniform4f(us, 2 * k / w, 2 * k / h, 1 / 600, oy); gl.uniform1f(uo, ox);
        gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0);
      }
    };
  }

  /* ------------------------------------------------------------------ one picture */
  function mount(stage) {
    var base = document.createElement('canvas'), top = document.createElement('canvas'), c = top.getContext('2d');
    stage.appendChild(base); stage.appendChild(top);
    var w = 0, h = 0, k = 1, ox = 0, oy = 0, yaw = -.38, held = params.has('yaw'), seen = false, raf = 0, t0 = 0, ready = false;
    if (held) yaw = (+params.get('yaw') || 0) * Math.PI / 180;
    var btn = document.getElementById('motion');
    var gl = land(base, function () { ready = true; draw(); wake(); });
    if (!gl && btn && btn.classList.contains('motion')) btn.hidden = true;

    function at(x, y, zz) {
      var X = x * Math.cos(yaw) - y * Math.sin(yaw), Y = x * Math.sin(yaw) + y * Math.cos(yaw);
      return [w / 2 + (X + ox) * k, h / 2 - (Y * SE + zz * CE + oy) * k];
    }
    function size() {
      var b = stage.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (!b.width) return;
      w = b.width; h = b.height; k = Math.min(w * .96 / MW, h * .96 / MH);   /* one size that fits at every angle */
      [base, top].forEach(function (x) { x.width = Math.round(w * d); x.height = Math.round(h * d); });
      c.setTransform(d, 0, 0, d, 0, 0); draw();
    }
    function draw() {
      if (!w) return;
      var e = extent(yaw); ox = -e.x; oy = -e.y;
      if (gl) gl.draw('photo', yaw, k, w, h, ox, oy);
      c.clearRect(0, 0, w, h);
      c.beginPath(); edge.forEach(function (p, n) { var s = at(p[0], p[1], p[2]); if (n) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); });
      c.closePath(); c.strokeStyle = 'rgb(138,180,255)'; c.lineWidth = 1.75; c.lineJoin = 'round'; c.stroke();
    }

    /* one steady turn, only while someone can see it */
    function off() { try { return localStorage.getItem('kbg-off') === '1'; } catch (e) { return memory; } }
    var memory = false;
    function moving() { return ready && !held && !reduce.matches && !off() && seen && !document.hidden; }
    function frame(t) {
      raf = 0; if (!moving()) { t0 = 0; return; }
      if (t0) { yaw = (yaw + Math.min(.5, (t - t0) / 1000) * 2 * Math.PI / TURN) % (2 * Math.PI); draw(); }
      t0 = t; raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf && moving()) { t0 = 0; raf = requestAnimationFrame(frame); } }
    function paint() { if (btn && btn.classList.contains('motion')) { btn.setAttribute('aria-checked', String(!off() && !reduce.matches)); btn.disabled = reduce.matches; } }
    if (btn && !btn.classList.contains('motion')) btn.addEventListener('click', function () { setTimeout(wake, 0); });
    else if (btn) btn.addEventListener('click', function () {
      var o = !off(); memory = o;
      try { if (o) localStorage.setItem('kbg-off', '1'); else localStorage.removeItem('kbg-off'); } catch (e) {}
      paint(); wake();
    });
    if (reduce.addEventListener) reduce.addEventListener('change', function () { paint(); wake(); });
    paint();

    if (gl) gl.need('photo');
    if (window.ResizeObserver) new ResizeObserver(size).observe(stage); else window.addEventListener('resize', size);
    size();
    if (window.IntersectionObserver) new IntersectionObserver(function (x) { seen = x[x.length - 1].isIntersecting; wake(); }).observe(stage); else seen = true;
    document.addEventListener('visibilitychange', wake);
  }
  window.Farm3D = { mount: mount };
  [].forEach.call(document.querySelectorAll('[data-farm-map]'), mount);
})();
