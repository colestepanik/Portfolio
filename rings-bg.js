/* rings-bg.js
   Slow expanding rings with split color channels, drawn by a small WebGL fragment shader.
   Written for this site in the style of the "shader animation" Cole liked, with two dials
   he asked for: much darker (brightness) and much slower (speed). No dependencies.

   Usage:
     <section id="hero"> ...content... </section>
     <script src="rings-bg.js"></script>
     <script>
       RingsBG.mount('#hero', { speed: 0.03, brightness: 0.32 });
     </script>
   The canvas is placed inside the target, behind its content. It pauses when the target is
   off screen or the tab is hidden, and shows a single still frame under prefers-reduced-motion
   or when the visitor has switched background motion off (same switch as kinetic-bg.js). */
(function (global) {
  'use strict';

  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes; uniform float uTime; uniform float uBright; uniform float uGrain;',
    'uniform vec3 uTint; uniform vec2 uCenter; uniform float uFacet; uniform float uFade; uniform float uSpan;',
    'uniform float uPeak; uniform float uSat; uniform vec4 uCalm; uniform float uCalmDepth; uniform float uInner;',
    'float hash(vec2 q){ q = fract(q * vec2(123.34, 456.21)); q += dot(q, q + 45.32); return fract(q.x * q.y); }',
    // one color channel: five rings of growing weight, each a thin bright line at its radius
    // Two wave groups half a cycle apart, so there is always a set of rings on screen even at a slow pace.
    'float chan(float r, float saw, float off){',
    '  float c = 0.0;',
    '  for (int g = 0; g < 2; g++) {',
    '    for (int i = 0; i < 5; i++) {',
    '      float fi = float(i);',
    '      float gone = fract(uTime + float(g) * 0.5 + (fi - off) * 0.05 / uSpan) * uSpan;',
    '      float life = uInner > 0.0 ? smoothstep(0.0, 0.35, gone) * (1.0 - smoothstep(uSpan - 0.35, uSpan, gone)) : 1.0;',  // with a hole, a ring fades in at its edge
    '      c += life * 0.002 * fi * fi / max(abs(uInner + gone - r + saw), 0.0004);',
    '    }',
    '  }',
    '  return c;',
    '}',
    'void main(){',
    '  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y) - uCenter;',
    '  float r = length(uv);',
    '  float saw = mod(uv.x + uv.y, uFacet);',          // diagonal sawtooth that breaks each ring into facets
    '  vec3 col = vec3(chan(r, saw, 0.0), chan(r, saw, 1.0), chan(r, saw, 2.0));',
    '  col = (1.0 - exp(-col * uBright)) * uPeak;',     // soft clip, then cap how bright a line can get
    '  float lum = dot(col, vec3(0.299, 0.587, 0.114));',
    '  col = mix(vec3(lum), col, uSat) * uTint;',
    '  vec2 sp = gl_FragCoord.xy / uRes; sp.y = 1.0 - sp.y;',  // optional quiet zone behind text
    '  col *= mix(1.0 - uCalmDepth, 1.0, smoothstep(0.55, 1.15, length((sp - uCalm.xy) / max(uCalm.zw, vec2(0.001)))));',
    '  col *= mix(1.0, smoothstep(2.4, 0.2, r), uFade);', // optional fall-off toward the edges
    '  if (uInner > 0.0) col *= smoothstep(uInner, uInner + 0.18, r);',  // nothing inside the hole
    '  col += (hash(gl_FragCoord.xy) - 0.5) * uGrain;',
    '  gl_FragColor = vec4(max(col, 0.0), 1.0);',
    '}'
  ].join('\n');

  var DEFAULTS = {
    speed: 0.03,        // wave cycles per second. Rings travel speed x span per second; the stock pace is about 0.75.
    span: 3.0,          // how far a wave travels before it wraps, in units of half the short side
    brightness: 0.32,   // glow around each line. 1 = stock
    peak: 0.62,         // cap on how bright a line itself gets. 1 = stock
    saturation: 0.85,   // 0 = grey lines, 1 = full color split
    calm: null,         // quiet zone behind text: { x: .5, y: .5, rx: .3, ry: .2, depth: .8 } in screen fractions
    tint: [1, 1, 1],    // multiply the result, e.g. [1, .82, .62] for a warm cast
    grain: 0.035,       // film grain, also hides banding in the dark areas
    facet: 0.2,         // size of the diagonal facets
    fade: 0.35,         // 0 = rings run to the edge, 1 = strong fall-off
    inner: 0,           // rings start at this distance from the center instead of at the center itself (same units)
    center: [0, 0],     // shift the ring origin, in units of the short side (x right, y up)
    phase: 0.31,        // where the still frame sits when motion is off
    dprCap: 1.5,
    storageKey: 'kbg-off'
  };

  var all = [];

  function mount(target, options) {
    var host = typeof target === 'string' ? document.querySelector(target) : target;
    if (!host) return null;
    var o = {}, k;
    for (k in DEFAULTS) o[k] = DEFAULTS[k];
    for (k in (options || {})) o[k] = options[k];

    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block';
    if (global.getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.insertBefore(cv, host.firstChild);

    var gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }) || cv.getContext('experimental-webgl');
    var inst = { o: o, cv: cv, host: host, gl: gl, raf: 0, t: o.phase, last: 0, visible: true, ok: !!gl };
    if (!gl) { cv.style.background = '#050506'; all.push(inst); return control(inst); }

    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var prog = gl.createProgram();
    try { gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); }
    catch (e) { if (global.console) console.warn('RingsBG shader failed', e); inst.ok = false; cv.style.background = '#050506'; all.push(inst); return control(inst); }
    gl.useProgram(prog);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    inst.u = {};
    ['uRes', 'uTime', 'uBright', 'uGrain', 'uTint', 'uCenter', 'uFacet', 'uFade', 'uSpan', 'uPeak', 'uSat', 'uCalm', 'uCalmDepth', 'uInner'].forEach(function (n) { inst.u[n] = gl.getUniformLocation(prog, n); });

    inst.size = function () {
      var dpr = Math.min(global.devicePixelRatio || 1, o.dprCap), r = host.getBoundingClientRect();
      var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    };
    inst.draw = function () {
      var u = inst.u;
      gl.uniform2f(u.uRes, cv.width, cv.height); gl.uniform1f(u.uTime, inst.t);
      gl.uniform1f(u.uBright, o.brightness); gl.uniform1f(u.uGrain, o.grain);
      gl.uniform3f(u.uTint, o.tint[0], o.tint[1], o.tint[2]); gl.uniform2f(u.uCenter, o.center[0], o.center[1]);
      gl.uniform1f(u.uFacet, o.facet); gl.uniform1f(u.uFade, o.fade); gl.uniform1f(u.uSpan, o.span);
      gl.uniform1f(u.uPeak, o.peak); gl.uniform1f(u.uSat, o.saturation);
      var c = o.calm || { x: .5, y: .5, rx: 1, ry: 1, depth: 0 };
      gl.uniform4f(u.uCalm, c.x, c.y, c.rx, c.ry); gl.uniform1f(u.uCalmDepth, c.depth || 0); gl.uniform1f(u.uInner, o.inner);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    inst.tick = function (now) {
      inst.raf = 0;
      var dt = inst.last ? Math.min(100, now - inst.last) : 16.7; inst.last = now;
      inst.t += o.speed * dt / 1000;
      inst.draw();
      if (running(inst)) inst.raf = requestAnimationFrame(inst.tick); else inst.last = 0;
    };
    inst.kick = function () { inst.size(); if (running(inst)) { if (!inst.raf) inst.raf = requestAnimationFrame(inst.tick); } else inst.draw(); };

    if (global.IntersectionObserver) {
      inst.io = new IntersectionObserver(function (es) { inst.visible = es[0].isIntersecting; inst.kick(); }, { rootMargin: '80px' });
      inst.io.observe(host);
    }
    if (global.ResizeObserver) { inst.ro = new ResizeObserver(function () { inst.size(); if (!inst.raf) inst.draw(); }); inst.ro.observe(host); }
    all.push(inst);
    inst.kick();
    return control(inst);
  }

  function still() {
    var off = false;
    try { off = global.localStorage && global.localStorage.getItem(DEFAULTS.storageKey) === '1'; } catch (e) {}
    return off || !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function running(inst) { return inst.ok && inst.visible && !document.hidden && !inst.stopped && !still(); }

  function control(inst) {
    return {
      set: function (opts) { for (var k in opts) inst.o[k] = opts[k]; if (inst.ok) inst.kick(); },
      pause: function () { inst.stopped = true; },
      resume: function () { inst.stopped = false; if (inst.ok) inst.kick(); },
      destroy: function () { cancelAnimationFrame(inst.raf); if (inst.io) inst.io.disconnect(); if (inst.ro) inst.ro.disconnect(); if (inst.cv.parentNode) inst.cv.parentNode.removeChild(inst.cv); all.splice(all.indexOf(inst), 1); },
      working: inst.ok
    };
  }

  document.addEventListener('visibilitychange', function () { all.forEach(function (i) { if (i.ok) i.kick(); }); });

  global.RingsBG = {
    mount: mount,
    /* call after the visitor flips the background-motion switch so every instance re-checks it */
    refresh: function () { all.forEach(function (i) { if (i.ok) i.kick(); }); }
  };
})(window);
