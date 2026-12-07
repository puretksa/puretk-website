/* puretk.sa — living worlds (7 Dec 2026). Each model on the carousel keeps a quiet life of its own:
   the camera fires its flash, the car turns and signals with high beams and brake lights,
   the basement car park lights up, the office gate opens for a car and closes behind it.
   Lights are drawn on a canvas laid over each model (800 x 800, the image's own coordinates).
   Only the world in front animates; nothing runs while the hero is off screen or the tab is hidden.
   Reduced motion: still models, no flashes. */
(function () {
  'use strict';
  var doc = document;
  var hero = doc.querySelector('.worlds');
  if (!hero || !window.requestAnimationFrame) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  var items = [].slice.call(hero.querySelectorAll('.w-item'));
  var active = 0, onScreen = true, t0 = performance.now(), since = {};
  window.addEventListener('worlds:select', function (e) { active = e.detail; since[active] = performance.now(); clearAll(); });

  /* ---------- helpers ---------- */
  var layer = function (li, size) {
    var c = doc.createElement('canvas');
    c.className = 'w-fx'; c.width = size; c.height = size; c.setAttribute('aria-hidden', 'true');
    li.appendChild(c);
    return c.getContext('2d');
  };
  var glow = function (x, cx, cy, r, rgb, a) {
    if (a <= 0.003) return;
    var g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
    g.addColorStop(0.35, 'rgba(' + rgb + ',' + (a * 0.45).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.fill();
  };
  var strip = function (x, pts, w, rgb, a, blur) {
    if (a <= 0.003) return;
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
    x.shadowColor = 'rgba(' + rgb + ',' + a + ')'; x.shadowBlur = blur;
    x.strokeStyle = 'rgba(' + rgb + ',' + a + ')'; x.lineWidth = w;
    x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]);
    x.stroke(); x.restore();
  };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var ease = function (v) { v = clamp(v); return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
  /* a pulse that is 1 between a and b, with soft edges of length s */
  var on = function (t, a, b, s) { s = s || 0.06; return clamp((t - a) / s) * clamp((b - t) / s); };

  /* ---------- 0 · the gate: the plate camera fires its flash ---------- */
  var scenes = [];
  scenes[0] = (function (li) {
    var x = layer(li, 800), P = 6.5;
    var leds = [[430, 288], [429, 313], [428, 339], [556, 271], [554, 295], [551, 321]];
    return function (t) {
      var k = t % P;
      x.clearRect(0, 0, 800, 800);
      /* status lamp blinks once a second */
      glow(x, 561, 238, 16, '255,150,60', 0.9 * on(k % 1.1, 0, 0.18, 0.04));
      /* infrared ring breathes between flashes */
      var ir = 0.22 + 0.12 * Math.sin(t * 2.4);
      leds.forEach(function (p) { glow(x, p[0], p[1], 11, '255,90,70', ir); });
      /* the flash: a sharp strike, then a slow fall, at long intervals (first one after the carousel settles) */
      var kk = t < 1.2 ? -1 : (t - 1.2) % P;
      var f = kk >= 0 && kk < 1.4 ? (kk < 0.04 ? kk / 0.04 : Math.exp(-(kk - 0.04) * 4.2)) : 0;
      if (f > 0.01) {
        x.save(); x.globalCompositeOperation = 'lighter';
        glow(x, 495, 305, 300, '255,255,255', 0.5 * f);
        glow(x, 495, 305, 120, '255,255,255', f);
        glow(x, 495, 305, 46, '255,255,255', f);
        leds.forEach(function (p) { glow(x, p[0], p[1], 26, '255,255,255', f); });
        x.restore();
        /* a four-point star on the lens */
        strip(x, [[495 - 260 * f, 305], [495 + 260 * f, 305]], 3, '255,255,255', f, 22);
        strip(x, [[495, 305 - 120 * f], [495, 305 + 120 * f]], 2, '255,255,255', 0.85 * f, 18);
        strip(x, [[495 - 70 * f, 305 - 70 * f], [495 + 70 * f, 305 + 70 * f]], 1.5, '255,255,255', 0.6 * f, 12);
        strip(x, [[495 - 70 * f, 305 + 70 * f], [495 + 70 * f, 305 - 70 * f]], 1.5, '255,255,255', 0.6 * f, 12);
        /* the beam towards the lane, and its pool of light on the ground */
        x.save(); x.globalAlpha = 0.5 * f;
        var g = x.createLinearGradient(495, 305, 800, 640);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.beginPath(); x.moveTo(475, 290); x.lineTo(800, 360); x.lineTo(800, 760); x.lineTo(520, 335); x.closePath(); x.fill();
        x.restore();
      }
      /* the read: an orange line scans the plate zone just after the flash */
      var s = (kk - 0.45) / 0.7;
      if (s > 0 && s < 1) strip(x, [[470 + 60 * s, 282], [470 + 60 * s, 330]], 2, '255,107,26', 0.9 * Math.sin(s * Math.PI), 10);
    };
  })(items[0]);

  /* ---------- 1 · the drivers: the car turns, stops, signals, turns again ---------- */
  scenes[1] = (function (li) {
    var n = +li.getAttribute('data-frames'), base = li.getAttribute('data-seq');
    if (!n || !base) return null;
    var c = li.querySelector('canvas.w-seq');
    if (!c) { c = doc.createElement('canvas'); c.className = 'w-seq'; c.width = 600; c.height = 600; li.appendChild(c); }
    var x = c.getContext('2d'), imgs = [], last = -1;
    var get = function () { if (!imgs.length) for (var i = 0; i < n; i++) { var im = new Image(); im.decoding = 'async'; im.src = base + ('0' + i).slice(-2) + '.webp'; imgs.push(im); } };
    li.addEventListener('pointerenter', get, { once: true });
    window.addEventListener('worlds:select', function (e) { if (e.detail === 1) get(); });
    var FPS = 14, FRONT = 10, REAR = 20, HF = 2.6, HR = 1.6;
    /* one lap: 0 → front (hold) → rear (hold) → back to 0 */
    var t1 = FRONT / FPS, t2 = t1 + HF, t3 = t2 + (REAR - FRONT) / FPS, t4 = t3 + HR, t5 = t4 + (n - REAR) / FPS;
    var frameAt = function (k) {
      if (k < t1) return { f: Math.floor(k * FPS) };
      if (k < t2) return { f: FRONT, hold: 'front', h: k - t1 };
      if (k < t3) return { f: FRONT + Math.floor((k - t2) * FPS) };
      if (k < t4) return { f: REAR, hold: 'rear', h: k - t3 };
      return { f: Math.min(n - 1, REAR + Math.floor((k - t4) * FPS)) };
    };
    return function (t) {
      get();
      var st = frameAt(t % t5), im = imgs[st.f];
      if (!im || !im.complete || !im.naturalWidth) return;
      li.classList.add('is-playing');
      x.clearRect(0, 0, 600, 600); x.drawImage(im, 0, 0, 600, 600); last = st.f;
      if (st.hold === 'front') {
        var h = st.h;
        /* daytime lights come up, then two flashes of the high beams, then a steady beam */
        var drl = clamp(h / 0.3);
        var hb = Math.max(on(h, 0.45, 0.7), on(h, 0.95, 1.2), on(h, 1.5, 2.3, 0.12));
        strip(x, [[204, 404], [260, 408], [311, 411], [362, 408], [418, 404]], 3, '255,250,235', 0.9 * drl, 14);
        strip(x, [[212, 432], [212, 458]], 3, '255,250,235', 0.9 * drl, 10);
        strip(x, [[412, 428], [412, 454]], 3, '255,250,235', 0.9 * drl, 10);
        if (hb > 0) {
          x.save(); x.globalCompositeOperation = 'lighter';
          glow(x, 228, 410, 85, '255,248,225', 0.42 * hb);
          glow(x, 396, 410, 85, '255,248,225', 0.42 * hb);
          glow(x, 228, 410, 26, '255,255,255', 0.9 * hb); glow(x, 396, 410, 26, '255,255,255', 0.9 * hb);
          /* the beams fall on the pedestal in front of the car */
          var g = x.createLinearGradient(0, 420, 0, 590);
          g.addColorStop(0, 'rgba(255,248,225,' + (0.22 * hb).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,248,225,0)');
          x.fillStyle = g; x.beginPath(); x.moveTo(200, 420); x.lineTo(425, 420); x.lineTo(560, 590); x.lineTo(60, 590); x.closePath(); x.fill();
          x.restore();
        }
      } else if (st.hold === 'rear') {
        var b = on(st.h, 0.15, HR - 0.15, 0.12);
        strip(x, [[172, 366], [230, 370], [275, 372], [330, 370], [378, 365]], 3.5, '255,40,30', 0.95 * b, 16);
        x.save(); x.globalCompositeOperation = 'lighter';
        glow(x, 186, 370, 55, '255,40,30', 0.6 * b);
        glow(x, 366, 368, 55, '255,40,30', 0.6 * b);
        x.restore();
        x.save(); x.globalAlpha = 0.25 * b; x.fillStyle = '#ff2a1e'; x.filter = 'blur(10px)';
        x.beginPath(); x.ellipse(275, 525, 120, 10, 0, 0, 6.2832); x.fill(); x.restore();
      }
    };
  })(items[1]);

  /* ---------- 2 · the owners: the basement car park comes alive ---------- */
  scenes[2] = (function (li) {
    var x = layer(li, 800), P = 6;
    var lamps = [[212, 586], [285, 597], [338, 603], [408, 608], [480, 611]];
    var cars = [ /* headlights (front faces left), tail lights */
      { h: [[172, 628], [180, 631]], r: [216, 621], a: 0.6 },
      { h: [[367, 632], [375, 635]], r: [401, 627], a: 2.0 },
      { h: [[459, 667], [469, 670]], r: [496, 657], a: 3.4 }
    ];
    /* evening comes to the building: it dims, its windows light one by one, then morning returns */
    var D = 14, src = new Image(), dusk = null;
    src.onload = function () {
      dusk = doc.createElement('canvas'); dusk.width = dusk.height = 800;
      var d = dusk.getContext('2d'); d.drawImage(src, 0, 0, 800, 800);
      d.globalCompositeOperation = 'source-in'; d.fillStyle = '#0b2230'; d.fillRect(0, 0, 800, 800);
    };
    src.src = li.querySelector('img').getAttribute('src');
    var wins = [
      [181, 302, 23, 38], [181, 362, 23, 39], [181, 424, 23, 38], [225, 306, 17, 38], [225, 367, 17, 38], [225, 429, 17, 37],
      [280, 310, 45, 50], [352, 315, 47, 47], [280, 374, 45, 51], [352, 380, 47, 47], [280, 437, 45, 50], [352, 442, 47, 50],
      [446, 322, 35, 40], [446, 386, 35, 43], [446, 450, 35, 42], [528, 317, 16, 43], [528, 381, 16, 42], [528, 444, 16, 43],
      [575, 305, 32, 52], [575, 367, 32, 53], [575, 432, 32, 53]
    ];
    var order = wins.map(function (w, i) { return (i * 7919) % 97 / 97; });  /* a fixed, scattered order */
    var win = function (w, a) {
      if (a <= 0.01) return;
      x.save(); x.globalAlpha = 0.8 * a;
      var g = x.createRadialGradient(w[0] + w[2] / 2, w[1] + w[3] * 0.6, 0, w[0] + w[2] / 2, w[1] + w[3] * 0.6, Math.max(w[2], w[3]) * 0.7);
      g.addColorStop(0, 'rgba(255,214,140,0.9)'); g.addColorStop(1, 'rgba(255,165,80,0.3)');
      x.fillStyle = g; x.fillRect(w[0] + 3, w[1] + 3, w[2] - 6, w[3] - 6);
      x.restore();
      glow(x, w[0] + w[2] / 2, w[1] + w[3] / 2, Math.max(w[2], w[3]) * 0.9, '255,190,110', 0.18 * a);
    };
    return function (t) {
      var k = t % P, e = t % D;
      x.clearRect(0, 0, 800, 800);
      /* 0–3 day · 3–5 dusk · 4–8 windows on · 8–11 night · 11–13 dawn */
      var night = clamp((e - 3) / 2) * (1 - clamp((e - 11) / 2));
      if (dusk && night > 0) { x.save(); x.globalAlpha = 0.42 * night; x.drawImage(dusk, 0, 0); x.restore(); }
      wins.forEach(function (w, i) {
        var tOn = 4 + order[i] * 4, tOff = 11 + order[i] * 1.8;
        win(w, clamp((e - tOn) / 0.25) * (1 - clamp((e - tOff) / 0.25)));
      });
      lamps.forEach(function (p, i) {
        var a = 0.55 + 0.08 * Math.sin(t * 3 + i * 1.7);
        if (i === 3 && (k > 4.6 && k < 4.75 || k > 4.9 && k < 4.98)) a = 0.1;  /* one tired lamp */
        glow(x, p[0], p[1], 26, '255,252,240', a);
        glow(x, p[0], p[1] + 18, 46, '255,248,230', a * 0.25);
      });
      cars.forEach(function (c) {
        var lit = on(k, c.a, c.a + 1.8, 0.15);
        c.h.forEach(function (p) { glow(x, p[0], p[1], 9, '255,250,230', lit); });
        glow(x, c.h[0][0] - 18, c.h[0][1] + 4, 30, '255,248,225', 0.35 * lit);
        glow(x, c.r[0], c.r[1], 8, '255,40,30', 0.8 * on(k, c.a + 1.3, c.a + 2.2, 0.1));
      });
    };
  })(items[2]);

  /* ---------- 3 · the organisations: the gate opens for a car and closes behind it ---------- */
  scenes[3] = (function (li) {
    var img = li.querySelector('img');
    var x = layer(li, 800), P = 9;
    var car = new Image(); car.decoding = 'async'; car.src = img.getAttribute('src').replace(/world-orgs(-gate)?\.webp$/, 'fx-car-rear.webp');
    var piv = [589, 624], L = 112, H = [-0.922, -0.042], OPEN = 1.43, CX = 525; /* closes towards the lot, opens to ~82 degrees */
    var arm = function (th) {
      var dx = L * (Math.cos(th) * H[0]), dy = L * (Math.cos(th) * H[1] - Math.sin(th));
      var tip = [piv[0] + dx, piv[1] + dy];
      x.save(); x.lineCap = 'round';
      x.shadowColor = 'rgba(0,0,0,0.25)'; x.shadowBlur = 4; x.shadowOffsetY = 2;
      x.strokeStyle = '#f4f1ea'; x.lineWidth = 6; x.beginPath(); x.moveTo(piv[0], piv[1]); x.lineTo(tip[0], tip[1]); x.stroke();
      x.shadowColor = 'transparent';
      x.strokeStyle = '#ff6b1a'; x.lineWidth = 4.2; x.setLineDash([9, 9]); x.lineDashOffset = -4;
      x.beginPath(); x.moveTo(piv[0] + dx * 0.08, piv[1] + dy * 0.08); x.lineTo(tip[0], tip[1]); x.stroke();
      x.restore();
    };
    var drawCar = function (cx, by, s, alpha, brake) {
      if (!car.complete || !car.naturalWidth || alpha <= 0) return;
      var w = 120 * s, h = 106 * s;
      x.save(); x.globalAlpha = alpha;
      x.fillStyle = 'rgba(0,0,0,0.28)'; x.beginPath(); x.ellipse(cx, by - 1, w * 0.5, h * 0.09, 0, 0, 6.2832); x.fill();
      x.drawImage(car, cx - w / 2, by - h, w, h);
      var ty = by - h + 51 * s;
      glow(x, cx - w * 0.38, ty, 9 * s * 4, '255,40,30', (0.35 + 0.6 * brake));
      glow(x, cx + w * 0.3, ty, 9 * s * 4, '255,40,30', (0.35 + 0.6 * brake));
      x.restore();
    };
    return function (t) {
      var k = t % P;
      x.clearRect(0, 0, 800, 800);
      /* the arm: closed → opens at 2.0s → stays → closes at 5.6s */
      var th = OPEN * (ease((k - 2.0) / 1.2) - ease((k - 5.6) / 1.3));
      /* the car: drives up, waits at the arm, drives through, parks and fades */
      var y, s, a, brake = 0;
      if (k < 1.6) { y = 712 - 60 * ease(k / 1.6); }            // approach
      else if (k < 3.1) { y = 652; brake = 1; }                    // waits at the gate
      else if (k < 4.6) { y = 652 - 58 * ease((k - 3.1) / 1.5); } // drives through
      else { y = 594; brake = on(k, 4.6, 5.4, 0.1); }              // parks
      s = 0.27 - 0.05 * clamp((712 - y) / 118);
      a = clamp(k / 0.5) * clamp((8.4 - k) / 0.8);
      var behind = y < piv[1];
      if (behind) drawCar(CX, y, s, a, brake);
      arm(th);
      if (!behind) drawCar(CX, y, s, a, brake);
      /* the clock tells the hours flying past: out of office time is when the car park earns */
      var m = (t * 36 + 60) * Math.PI / 180, hr = (t * 3 + 305) * Math.PI / 180, sx = 46 / 53;
      x.save(); x.strokeStyle = '#262626'; x.lineCap = 'round';
      x.lineWidth = 4.5; x.beginPath(); x.moveTo(290, 357); x.lineTo(290 + Math.sin(hr) * 27 * sx, 357 - Math.cos(hr) * 27); x.stroke();
      x.lineWidth = 3; x.beginPath(); x.moveTo(290, 357); x.lineTo(290 + Math.sin(m) * 41 * sx, 357 - Math.cos(m) * 41); x.stroke();
      x.fillStyle = '#262626'; x.beginPath(); x.arc(290, 357, 3.2, 0, 6.2832); x.fill(); x.restore();
      /* the box lamp: red when closed, green when open */
      glow(x, 584, 637, 7, th > 0.6 ? '60,220,120' : '255,50,40', 0.95);
    };
  })(items[3]);

  /* ---------- the loop ---------- */
  var clearAll = function () {
    items.forEach(function (li, i) {
      var fx = li.querySelector('canvas.w-fx');
      if (fx && i !== active) fx.getContext('2d').clearRect(0, 0, fx.width, fx.height);
      if (i === 1 && i !== active) li.classList.remove('is-playing');
    });
  };
  /* the gate arm lives on the canvas, so the closed state is drawn once for every world */
  var tick = function (now) {
    requestAnimationFrame(tick);
    if (!onScreen || doc.hidden) return;
    var t = (now - (since[active] || t0)) / 1000;
    var sc = scenes[active];
    if (sc) sc(t);
    if (active !== 3 && scenes[3]) scenes[3](0);   /* keep the gate arm drawn on the side */
  };
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; }).observe(hero);
  requestAnimationFrame(tick);
})();
