/* puretk.sa — motion (Hallmark redesign, 6 Dec 2026). One settle on the hero (the plate arrives inside its corners),
   one reveal for the two step lists. Content is visible without script and under reduced motion; the heading is
   never split into letters, so search engines and screen readers read it whole. Built on 11Pen PenMotion. */
(function () {
  var P = window.PenMotion;
  if (!P) return;
  var doc = document, root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || doc).querySelectorAll(s)); };

  P.media({ motion: '(prefers-reduced-motion: no-preference)' }, function (c) {
    if (!c.motion) return;
    root.classList.add('js-motion');

    /* the one settle: corners close in, the plate lands, the readout follows (about 0.7s in all) */
    if ($('.hero .scanner')) {
      P.enter($$('.scanner .corner'), { from: { opacity: 0, scale: 1.15 }, duration: 520, stagger: 40 });
      P.enter($('.scanner .plate'), { from: { y: 10, opacity: 0 }, duration: 560, delay: 120 });
      P.enter($('.readout'), { from: { y: 8, opacity: 0 }, duration: 420, delay: 300 });
    }

    /* one reveal: the step lists, staggered by --i */
    [$('.journey'), $('.fde-steps')].forEach(function (list) {
      if (!list) return;
      $$(':scope > li', list).forEach(function (li, i) { li.style.setProperty('--i', i); });
      P.onView(list, function () { list.classList.add('in'); });
    });

    return function () { root.classList.remove('js-motion'); };
  });
})();
