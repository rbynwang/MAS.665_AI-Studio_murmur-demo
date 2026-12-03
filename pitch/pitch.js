/* The pitch pages' small behaviours: the cover's grid of squares, the tab of the part on screen, and text that rises into place as it is reached.
   The squares follow the deck's cover: one every 307 px across and 250 px down, blue, with a few in violet and orange.
   Each square drifts a little, a moment after its neighbour, so the grid moves as one flock. */
(() => {
  const SIZE = 20, EDGE = 30, DOWN = 250, ACROSS = 306.67, GAP = 16;
  const ACCENT = { '5,0': 'orange', '1,1': 'violet', '4,2': 'violet', '1,3': 'orange' };   // column,row on the cover
  const square = document.getElementById('t-square');

  const pill = document.querySelector('.pill');

  /* The places a square must leave clear, as the cover does behind its wordmark: the words and links that share the
     square's ground, and the pinned bar where it rests over the head of the cover and of the close. Each is [left, top, right, bottom] in the box. */
  function clear(box) {
    const at = box.getBoundingClientRect(), p = pill.getBoundingClientRect();
    const words = [...box.parentElement.children].filter((e) => e !== box).map((e) => e.getBoundingClientRect())
      .map((r) => [r.left - at.left, r.top - at.top, r.right - at.left, r.bottom - at.top]);
    const down = box.parentElement.classList.contains('hero') ? 0 : at.height - window.innerHeight;   // the cover starts the page, the close ends it
    words.push([p.left, down + p.top, p.right, down + p.bottom]);
    return words;
  }

  function fill(box) {
    const w = box.clientWidth, h = box.clientHeight, keep = clear(box);
    const cols = Math.max(2, Math.round((w - 2 * EDGE - SIZE) / ACROSS)), rows = Math.max(2, Math.round((h - 2 * EDGE - SIZE) / DOWN));
    const dx = (w - 2 * EDGE - SIZE) / cols, dy = (h - 2 * EDGE - SIZE) / rows;
    const made = [];
    for (let r = 0; r <= rows; r += 1) {
      for (let c = 0; c <= cols; c += 1) {
        const x = EDGE + c * dx, y = EDGE + r * dy;
        if (keep.some(([l, t, rt, b]) => x + SIZE > l - GAP && x < rt + GAP && y + SIZE > t - GAP && y < b + GAP)) continue;
        const s = square.content.firstElementChild.cloneNode(true);
        s.style.left = `${x}px`; s.style.top = `${y}px`;
        s.style.setProperty('--wait', `${(c * 0.22 + r * 0.14).toFixed(2)}s`);
        const tone = ACCENT[`${c % 7},${r % 5}`];
        if (tone) s.dataset.tone = tone;
        made.push(s);
      }
    }
    box.replaceChildren(...made);
  }

  const flocks = [...document.querySelectorAll('.flock')];
  const place = () => flocks.forEach(fill);
  place();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);      // the words take their final size with the font
  window.addEventListener('load', place);
  let wait = 0;
  window.addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(place, 120); });

  /* The tab of a part of this page (How it works) is marked while that part, or a section that belongs to it, crosses the
     middle of the screen. A tab that leads to another page is marked in that page's own markup. */
  const tab = document.querySelector('.tabs [data-part]');
  if (tab && 'IntersectionObserver' in window) {
    const part = tab.dataset.part, on = new Set();
    const mid = new IntersectionObserver((hits) => {
      hits.forEach((hit) => (hit.isIntersecting ? on.add(hit.target) : on.delete(hit.target)));
      if (on.size) tab.setAttribute('aria-current', 'true'); else tab.removeAttribute('aria-current');
    }, { rootMargin: '-50% 0px -50% 0px' });
    [document.getElementById(part), ...document.querySelectorAll(`[data-${part}]`)].filter(Boolean).forEach((e) => mid.observe(e));
  }

  const rising = [...document.querySelectorAll('.rise')];
  if (!('IntersectionObserver' in window)) { rising.forEach((e) => e.classList.add('in')); return; }
  const seen = new IntersectionObserver((hits) => hits.forEach((hit) => {
    if (hit.isIntersecting) { hit.target.classList.add('in'); seen.unobserve(hit.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  rising.forEach((e) => seen.observe(e));
  document.documentElement.classList.add('moves');
})();
