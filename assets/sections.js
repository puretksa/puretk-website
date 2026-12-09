/* puretk.sa — sections (v3, 6 Dec 2026)
   1. The gate: pinned on desktop, scroll drives three acts: register (the card fills), enter (the plate is scanned,
      the welcome arrives), exit (the clock runs from 8:42 to 10:12, the receipt arrives). Stops when scrolling stops.
   2. The parking timeline: a range control that says which part of the tariff a stay falls in, never an amount.
   3. Behind the gate: each line icon draws itself once.
   4. Milestones: the line fills with scroll.
   5. Owners close: the building model rises once.
   Without script, on phones and with reduced motion: every layer is shown, still and complete. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, G = window.gsap, ST = window.ScrollTrigger;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rtl = (root.getAttribute('dir') || '').toLowerCase() === 'rtl';
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || doc).querySelectorAll(s)); };

  /* ---------- 2. parking timeline (works with or without motion) ---------- */
  var tl = $('.tl');
  if (tl) {
    var range = $('.tl-range', tl), out = $('.tl-v', tl), msg = $('.tl-out', tl), fill = $('.tl-fill', tl);
    var fmt = function (m) {
      var h = Math.floor(m / 60), r = m % 60, d = tl.dataset, s = '';
      if (h === 1) s = (rtl ? 'ساعة' : '1 ' + d.h); else if (h === 2) s = (rtl ? d.hs : '2 ' + d.hs); else if (h > 2) s = h + ' ' + d.hs;
      if (r) s += (s ? (rtl ? ' و' : ' ') : '') + r + ' ' + d.m;
      return s;
    };
    var upd = function () {
      var v = +range.value, max = +range.max;
      out.textContent = fmt(v);
      msg.textContent = v <= 20 ? tl.dataset.free : tl.dataset.paid;
      tl.classList.toggle('is-free', v <= 20);
      fill.style.transform = 'scaleX(' + (v / max).toFixed(4) + ')';
    };
    range.addEventListener('input', upd);
    upd();
  }

  /* ---------- 1. the gate: the Si Park app on a foldable that starts closed ---------- */
  var gate = $('.gate'), body = $('.sp-body'), fold = gate && $('.fold', gate), scene = null, render = null;
  if (gate) {
    var steps = $$('.journey .step'), btns = $$('.step-btn'), views = $$('.app-view', gate);
    var fields = $$('.app-form li', gate), timer = $('.g-timer', gate), line = $('.gc-line', gate), card = $('.s-gate', gate);
    var plate = $('.gc-plate', gate), receipt = $('.v-out .app-rows', gate), paid = $('.app-paid', gate);
    var camLine = $('.cam-line', gate), camFrame = $('.cam-frame', gate);
    var act = -1;
    var mmss = function (m) { m = Math.round(m); return Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2); };
    var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
    var show = function (k) {
      if (k === act) return; act = k;
      steps.forEach(function (s, j) { s.classList.toggle('is-on', j === k); });
      btns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === k ? 'true' : 'false'); });
      views.forEach(function (v) { v.classList.toggle('is-on', +v.getAttribute('data-layer') === k); });
      if (card) card.classList.toggle('is-reading', k === 1);
      gate.setAttribute('data-act', String(k));
    };
    var fill = function (a) { fields.forEach(function (f, i) { f.classList.toggle('is-done', a > (i + 1) * 0.25); }); };
    var tick = { m: 0 };
    var runTimer = function () {
      if (!G || reduce) { timer.textContent = mmss(90); return; }
      G.fromTo(tick, { m: 0 }, { m: 90, duration: 1.4, ease: 'power2.out', onUpdate: function () { timer.textContent = mmss(tick.m); } });
    };
    gate.classList.add('js-gate');
    show(0); fill(1);

    /* the unfold: frames of one render, drawn to a canvas */
    var cv = $('.fold-seq', fold), cx = cv && cv.getContext('2d'), frames = [], N = fold ? +fold.getAttribute('data-frames') : 0, lastK = -1;
    var load = function () {
      if (frames.length || !N) return;
      for (var i = 0; i < N; i++) { var im = new Image(); im.decoding = 'async'; im.src = fold.getAttribute('data-seq') + ('0' + i).slice(-2) + '.webp'; frames.push(im); }
    };
    var draw = function (t) {
      var k = Math.round(clamp(t) * (N - 1));
      while (k > 0 && !(frames[k] && frames[k].complete && frames[k].naturalWidth)) k--;
      if (k === lastK || !frames[k] || !frames[k].complete) return;
      lastK = k; cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(frames[k], 0, 0, cv.width, cv.height);
    };
    var phase = function (ph) { if (fold.getAttribute('data-phase') !== ph) fold.setAttribute('data-phase', ph); };
    var scan = function (a) {   /* the scan line sweeps the code twice, then the frame locks */
      var h = camFrame.offsetHeight, y = ((a * 2) % 1) * h;
      camLine.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
      camLine.style.opacity = a > 0.05 && a < 0.78 ? '1' : '0';
      fold.classList.toggle('is-locked', a >= 0.8);
    };
    /* one progress, 0 to 1, drives the whole story */
    render = function (p) {
      if (p < 0.22) { phase('closed'); scan(p / 0.22); show(0); fill(0); }
      else if (p < 0.5) { phase('moving'); fold.classList.add('is-locked'); draw((p - 0.22) / 0.28); show(0); fill(0); }
      else {
        phase('open');
        show(p < 0.68 ? 0 : p < 0.84 ? 1 : 2);
        fill(clamp((p - 0.5) / 0.14));
        timer.textContent = mmss(90 * clamp((p - 0.7) / 0.1));
        var l = clamp((p - 0.71) / 0.06);
        line.style.transform = 'translateY(' + (l * (plate.offsetHeight - 2)).toFixed(1) + 'px)';
        line.style.opacity = l > 0 && l < 1 ? '1' : '0';
        var r = p > 0.87;
        receipt.style.opacity = paid.style.opacity = r ? '1' : '0';
        receipt.style.transform = paid.style.transform = r ? 'none' : 'translateY(18px)';
      }
    };
    var reset = function () {
      fold.removeAttribute('data-phase'); fold.classList.remove('is-locked'); act = -1; show(0); fill(1);
      receipt.style.cssText = paid.style.cssText = ''; line.style.cssText = '';
    };
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var k = +b.getAttribute('data-k');
        if (scene) {
          var y = scene.start + (scene.end - scene.start) * [0.06, 0.74, 0.93][k];
          window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
          return;
        }
        reset(); show(k);
        if (k === 1) runTimer();
      });
    });
    if (fold && 'IntersectionObserver' in window && !reduce && G) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { load(); io.disconnect(); } }, { rootMargin: '120% 0px' });
      io.observe(fold);
    }
  }

  if (!G || !ST || reduce) return;
  G.registerPlugin(ST);
  var mm = G.matchMedia();

  /* keep the pinned scene in step with the page: if anything above it changes height after load
     (web fonts arriving, images, a world with a longer title), measure the triggers again */
  var refreshSoon = (function () { var t; return function () { clearTimeout(t); t = setTimeout(function () { ST.refresh(); }, 200); }; })();
  window.addEventListener('load', refreshSoon);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(refreshSoon);
  if ('ResizeObserver' in window) {
    var heroEl = $('.worlds'), spHead = $('.sp-head'), sizes = [];
    [heroEl, spHead].forEach(function (el, i) {
      if (!el) return;
      new ResizeObserver(function (en) {
        var h = Math.round(en[0].contentRect.height);
        if (sizes[i] !== undefined && Math.abs(h - sizes[i]) > 2) refreshSoon();
        sizes[i] = h;
      }).observe(el);
    });
  }

  /* desktop: pinned, scroll scrubs the story */
  if (gate && body && fold) mm.add('(min-width: 60.01rem)', function () {
    gate.classList.add('is-scene');
    var st = { p: 0 };
    var tw = G.to(st, { p: 1, ease: 'none', onUpdate: function () { render(st.p); },
      scrollTrigger: { trigger: body, start: 'top 8%', end: '+=2600', pin: true, scrub: 0.6, invalidateOnRefresh: true } });
    scene = tw.scrollTrigger;
    render(0);
    return function () { gate.classList.remove('is-scene'); scene = null; reset(); };
  });

  /* phones and tablets: no pinning; the phone scans and opens once when it comes into view, then the steps are taps */
  if (gate && fold) mm.add('(max-width: 60rem)', function () {
    var st = { p: 0 };
    render(0);
    var tl = G.timeline({ paused: true, onUpdate: function () { render(st.p); } });
    tl.to(st, { p: 0.22, duration: 1.8, ease: 'none' })
      .to(st, { p: 0.5, duration: 1.7, ease: 'power1.inOut' })
      .to(st, { p: 0.64, duration: 1.0, ease: 'none' });
    var trig = ST.create({ trigger: fold, start: 'top 70%', once: true, onEnter: function () { tl.play(); } });
    return function () { trig.kill(); tl.kill(); reset(); };
  });

  /* the drivers world now lives in worlds-fx.js (continuous turn, high beams, brake lights) */

  /* ---------- 3. icons draw once ---------- */
  $$('.feats .ico').forEach(function (svg) {
    var paths = $$('path, rect, circle', svg);
    paths.forEach(function (p) {
      var len = p.getTotalLength ? p.getTotalLength() : 100;
      p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
    });
    ST.create({ trigger: svg, start: 'top 85%', once: true, onEnter: function () {
      G.to(paths, { strokeDashoffset: 0, duration: 0.9, stagger: 0.08, ease: 'power2.out' });
    } });
  });

  /* ---------- 4. milestones line ---------- */
  var mf = $('.miles-fill');
  if (mf) mm.add('(min-width: 60.01rem)', function () {
    G.fromTo(mf, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.miles-wrap', start: 'top 75%', end: 'bottom 55%', scrub: 0.5 } });
    var items = $$('.miles li');
    items.forEach(function (li, i) {
      ST.create({ trigger: '.miles-wrap', start: 'top 75%', end: 'bottom 55%', onUpdate: function (s) { li.classList.toggle('is-on', s.progress >= i / items.length); } });
    });
  });

  /* ---------- 5. owners close ---------- */
  var ci = $('.cl-img');
  if (ci) G.from(ci, { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: ci, start: 'top 85%', once: true } });
})();
