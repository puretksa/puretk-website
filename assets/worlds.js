/* puretk.sa — worlds (v3, 6 Dec 2026). The products and services ride an elliptical carousel; choosing one
   turns the whole hero into its colour world in one timeline (~1s): the carousel turns, the colours cross,
   the old text leaves, the new text and its three tags arrive in layers. Then a scroll scene for Si Park.
   Rules: no autoplay, no overlapping transitions, drag + keys + tabs, content visible without script,
   reduced motion = instant swaps and no pinning. GSAP 3.13 (self-hosted). */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, G = window.gsap;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rtl = (root.getAttribute('dir') || '').toLowerCase() === 'rtl';

  /* ---------- the worlds carousel ---------- */
  var hero = doc.querySelector('.worlds');
  if (hero) {
    var ids = JSON.parse(doc.getElementById('worlds-data').textContent), cs = window.getComputedStyle(root);
    var data = ids.map(function (w) { var id = w.id || w; return { id: id, tone: w.tone || 'dark', c: ['dark', 'mid', 'light', 'accent'].map(function (k) { return cs.getPropertyValue('--world-' + id + '-' + k).trim(); }) }; });
    var $$ = function (s) { return [].slice.call(hero.querySelectorAll(s)); };
    var tabs = $$('.w-tab'), panels = $$('.w-panel'), items = $$('.w-item');
    var stage = hero.querySelector('.w-stage'), ghost = hero.querySelector('.w-ghost'), cur = hero.querySelector('.w-cur');
    var N = items.length, active = 0, state = { pos: 0 }, busy = null, drag = null;
    hero.classList.add('js-worlds');
    /* the world's colours live on the root so the header turns with the hero */
    ['--w-dark', '--w-mid', '--w-light', '--w-accent'].forEach(function (k) { hero.style.removeProperty(k); });
    var fitGhost = function () {
      var len = Math.max(4, ghost.textContent.trim().length);
      ghost.style.fontSize = Math.min(144, stage.clientWidth * 1.5 / len) + 'px';
    };
    var paint = function (i) {
      var c = data[i].c;
      root.style.setProperty('--w-dark', c[0]); root.style.setProperty('--w-mid', c[1]);
      root.style.setProperty('--w-light', c[2]); root.style.setProperty('--w-accent', c[3]);
      tone(i);
    };
    var tone = function (i) { root.classList.toggle('w-tone-light', data[i].tone === 'light'); };
    paint(0);
    var wrap = function (d) { d = ((d % N) + N) % N; return d > N / 2 ? d - N : d; };
    var layout = function () {
      var w = stage.clientWidth, h = stage.clientHeight, iw = items[0].offsetWidth, Rx = Math.min(w * 0.42, (w / 2 - 0.36 * iw) / 0.95), Ry = h * 0.2;
      items.forEach(function (el, i) {
        var d = wrap(i - state.pos), th = d * 2 * Math.PI / N, depth = (Math.cos(th) + 1) / 2;
        var x = Math.sin(th) * Rx * (rtl ? -1 : 1), y = -(1 - Math.cos(th)) * Ry;
        var sc = 0.36 + 0.64 * Math.pow(depth, 1.6);
        el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
        el.style.opacity = (0.22 + 0.78 * Math.pow(depth, 1.3)).toFixed(3);
        el.style.zIndex = String(Math.round(depth * 100));
        el.classList.toggle('is-front', Math.abs(d) < 0.5);
      });
    };

    var select = function (i, force) {
      i = ((i % N) + N) % N;
      if (i === active && !force) return;
      if (busy) { var b0 = busy; busy = null; b0.progress(1); b0.kill(); }   // never two transitions at once
      var prev = active; active = i;
      try { window.dispatchEvent(new CustomEvent('worlds:select', { detail: i })); } catch (e) {}
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
      cur.textContent = String(i + 1);
      var dest = state.pos + wrap(i - state.pos), oldP = panels[prev], newP = panels[i];
      var name = tabs[i].textContent;

      if (reduce || !G) {
        state.pos = dest; layout(); paint(i);
        if (oldP !== newP) { oldP.hidden = true; newP.hidden = false; }
        ghost.textContent = name; fitGhost();
        return;
      }
      var c = data[i].c, side = rtl ? -1 : 1;
      var tl = G.timeline({ defaults: { ease: 'power3.out' }, onComplete: function () { busy = null; state.pos = ((Math.round(state.pos) % N) + N) % N; layout(); } });
      tl.to(state, { pos: dest, duration: 1.05, ease: 'power3.inOut', onUpdate: layout }, 0)
        .to(root, { '--w-dark': c[0], '--w-mid': c[1], '--w-light': c[2], '--w-accent': c[3], duration: 0.9, ease: 'power2.inOut' }, 0)
        .to(ghost, { opacity: 0, xPercent: 8 * side, duration: 0.3, ease: 'power2.in' }, 0)
        .add(function () { ghost.textContent = name; fitGhost(); tone(i); }, 0.45)
        .fromTo(ghost, { opacity: 0, xPercent: -8 * side }, { opacity: 0.08, xPercent: 0, duration: 0.7 }, 0.34);
      if (oldP !== newP) {
        tl.to(oldP.children, { y: -16, opacity: 0, duration: 0.28, stagger: 0.035, ease: 'power2.in' }, 0)
          .add(function () { oldP.hidden = true; G.set(oldP.children, { clearProps: 'transform,opacity' }); newP.hidden = false; }, 0.32)
          .from(newP.querySelectorAll('.w-name, .w-line, .btn'), { y: 24, opacity: 0, duration: 0.6, stagger: 0.07 }, 0.34);
        /* the three tags arrive from the stage side in three depth layers */
        var tags = newP.querySelectorAll('.w-chips li');  /* kind + three tags */
        [0.5, 0.65, 0.8, 0.95].forEach(function (d, k) {
          if (tags[k]) tl.from(tags[k], { x: (90 + 40 * k) * -side * -1, opacity: 0, scale: 0.92 - 0.04 * k, duration: d }, 0.42 + 0.06 * k);
        });
      }
      busy = tl;
    };

    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { select(k); });
      t.addEventListener('keydown', function (e) {
        var step = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[e.key];
        var to = step !== undefined ? active + step : e.key === 'Home' ? 0 : e.key === 'End' ? N - 1 : null;
        if (to === null) return;
        e.preventDefault(); select(to); tabs[((to % N) + N) % N].focus();
      });
    });
    hero.querySelector('.w-next').addEventListener('click', function () { select(active + 1); });
    hero.querySelector('.w-prev').addEventListener('click', function () { select(active - 1); });

    /* drag the carousel: it follows the finger, then settles on the nearest world */
    stage.addEventListener('pointerdown', function (e) {
      if (busy) { var b0 = busy; busy = null; b0.progress(1); b0.kill(); }
      drag = { x: e.clientX, p: state.pos, moved: false, id: e.pointerId, target: e.target.closest('.w-item') };
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; stage.setPointerCapture(drag.id); stage.classList.add('is-drag'); }
      if (drag.moved) { state.pos = drag.p + (rtl ? 1 : -1) * dx / (stage.clientWidth * 0.32); layout(); }
    });
    var end = function () {
      if (!drag) return;
      var d = drag; drag = null; stage.classList.remove('is-drag');
      if (d.moved) select(Math.round(state.pos), true);
      else if (d.target) select(+d.target.getAttribute('data-i'));
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    window.addEventListener('resize', function () { layout(); fitGhost(); });
    layout(); fitGhost();
  }

})();
