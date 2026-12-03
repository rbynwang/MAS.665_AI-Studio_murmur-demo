/* A phone in the Live user view: three screens, each one phone screen high, one under the other (narrow.css).
     1 Network   the page's map, with its Back, Next and Auto
     2 Step      the page's step panel: the step on screen, its terminal and the timeline
     3 Owner     the owner's panel
   The first two are the two halves of the one page in the frame, seen through a window that stays in place while the reader
   scrolls past its two stops. This script says which screen is nearest (body data-part, which chooses the half), marks it in
   the bar at the foot, and takes a press on the bar to that screen. Between the first two stops it also says how far the
   scroll is from the nearer one, so the half on screen lifts and fades under the finger and the other comes up in its place. */
(function () {
  'use strict';
  const V = window.Preview, box = document.getElementById('stage'), win = document.getElementById('win'), keys = [...document.querySelectorAll('#nav button')];
  const PARTS = keys.map((b) => b.dataset.part), LIFT = 56;
  const on = () => V.narrow.matches && document.body.dataset.mode === 'user';
  function mark() {
    if (!on()) { delete document.body.dataset.part; win.style.removeProperty('--fade'); win.style.removeProperty('--lift'); box.scrollTop = 0; return; }
    const at = box.scrollTop / win.offsetHeight, half = Math.min(1, at), near = Math.round(half);
    win.style.setProperty('--fade', (1 - 2 * Math.abs(half - near)).toFixed(3));
    win.style.setProperty('--lift', ((near - half) * 2 * LIFT).toFixed(1) + 'px');
    const part = PARTS[Math.max(0, Math.min(PARTS.length - 1, Math.round(at)))];
    if (document.body.dataset.part === part) return;
    document.body.dataset.part = part;
    keys.forEach((b) => { if (b.dataset.part === part) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }
  keys.forEach((b) => b.addEventListener('click', () => box.scrollTo({ top: PARTS.indexOf(b.dataset.part) * win.offsetHeight, behavior: 'smooth' })));
  box.addEventListener('scroll', mark, { passive: true });
  window.addEventListener('resize', mark);
  V.narrow.addEventListener('change', mark);
  new MutationObserver(mark).observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
  mark();
})();
