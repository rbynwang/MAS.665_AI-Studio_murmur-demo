/* The demo page's frame. It holds the page itself (Murmur_NG_Agent_Network_v6_Split_View.html, untouched) twice: once as the
   recorded replay (the page's own Split view and Data view), and once in its own Live mode, asking the live network.
   It dresses both with the deck's colours (deck_theme.css), the map by names only (map_names.css) and the frame's own rules
   (page_frame.css; in the live page, on a phone, page_narrow.css too), switches between the three views, fits the owner's
   phone to its column and flips the panel between its two views.

   The live network's address is the one in this page's link (?live=<address>) or, with none, the one in live.json beside it
   ({"live": "<address>"}). It is used only once its /live/state.json has answered; with no answer the page stays on the
   recorded run. What the owner's panel shows is phone.js, and how it follows the network is follow.js. */
window.Preview = (function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const PAGE = 'Murmur_NG_Agent_Network_v6_Split_View.html', ASK_MS = 8000, QUARTER_MS = 900000, LAST_TQ = 400;
  const SHEETS = [['deck-font', 'https://fonts.googleapis.com/css2?family=Cabin:wght@400;500;600;700&display=swap'], ['deck-theme', 'ui/deck_theme.css?v=7'],
    ['deck-names', 'ui/map_names.css?v=9'], ['deck-frame', 'ui/page_frame.css?v=11']];
  const NARROW = ['deck-narrow', 'ui/page_narrow.css?v=4'];
  const narrow = window.matchMedia('(max-width: 760px)');
  const state = { base: null, t0: '' };

  /* ---- the page in a frame, in the deck's colours */
  const replay = $('page'), live = $('live');
  const inside = (frame) => { try { return frame.contentDocument; } catch (e) { return null; } };
  function dress(frame) {
    const doc = inside(frame);
    if (!doc || !doc.head || !doc.getElementById('app') || doc.getElementById('deck-theme')) return;
    SHEETS.concat(frame === live ? [NARROW] : []).forEach(([id, href]) => {
      const link = doc.createElement('link'); link.id = id; link.rel = 'stylesheet'; link.href = new URL(href, location.href).href;
      link.addEventListener('load', () => { frame.contentWindow.dispatchEvent(new Event('resize')); tall(); });     /* the map fits itself again */
      doc.head.appendChild(link);
    });
    if (frame === live && window.ResizeObserver) new ResizeObserver(tall).observe(doc.getElementById('app'));
  }
  [replay, live].forEach((f) => f.addEventListener('load', () => { dress(f); mode(now); hear(inside(f)); top(); }));

  /* a frame's own address ends in a view's name ("#split"), and going to it pulls a page that scrolls (a narrow window, a
     phone) down to the frame. Until the reader first touches the page, and for its first seconds only, it is put back at its top. */
  const TOP_MS = 5000, FIRST = ['pointerdown', 'wheel', 'touchstart', 'keydown'];
  let touched = false;
  function hear(doc) { if (doc) FIRST.forEach((k) => doc.addEventListener(k, () => { touched = true; }, { passive: true, capture: true })); }
  function top() { if (!touched && performance.now() < TOP_MS && window.scrollY) window.scrollTo(0, 0); }
  hear(document);
  window.addEventListener('scroll', top, { passive: true });

  /* ---- the owner's panel: a phone drawn 470 wide and shown smaller, as one piece, in a narrower column; its two views.
          On a phone nothing is scaled and no phone is drawn: the page and the panel take the phone's own width, and the
          live page is as tall as what it holds, so the whole of it scrolls as one page. */
  const fit = $('fit'), sheet = $('sheet'), left = $('left');
  function size() { sheet.style.setProperty('--s', narrow.matches ? '1' : Math.max(0.6, Math.min(1, (fit.clientWidth - 24) / 470)).toFixed(4)); }
  function zoom() { [replay, live].forEach((f) => f.style.setProperty('--z', narrow.matches ? '1' : Math.min(1, left.clientWidth / 1180).toFixed(4))); }
  let most = 0, wide = 0;                               /* the tallest the live page has been at this width: it only grows, so a short
                                                           step does not pull the owner's view up under a reader */
  function tall() {
    const app = narrow.matches && now === 'user' && state.base && inside(live) && inside(live).getElementById('app');
    if (!app) { live.style.height = ''; most = 0; return; }
    if (wide !== window.innerWidth) { wide = window.innerWidth; most = 0; }
    most = Math.max(most, Math.ceil(app.getBoundingClientRect().height));
    live.style.height = most + 'px';
  }
  const tabs = [...document.querySelectorAll('#views button')];
  function view(v) { $('view-home').hidden = v !== 'home'; $('view-term').hidden = v !== 'term'; tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v))); }
  tabs.forEach((b) => b.addEventListener('click', () => view(b.dataset.view)));

  /* ---- the three views. Split view and Data view are the recorded page's own: its own tab is pressed. Live user is the page's
          Live view, whole (its map, its step panel, its bar and timeline), with the owner's panel beside it; with no live
          network it is the recorded page with the panel beside it. The live page is loaded once the network has answered. */
  const MODES = ['split', 'data', 'user'], pills = [...document.querySelectorAll('#modes button')];
  let now = MODES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'user';
  function mode(v) {
    now = v; document.body.dataset.mode = v;
    pills.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === v)));
    if (v === 'user' && state.base && !live.getAttribute('src')) live.src = PAGE + '?live=' + encodeURIComponent(state.base);
    const doc = v === 'user' && state.base ? null : inside(replay);
    if (doc && doc.documentElement) {
      const tab = doc.getElementById(v === 'data' ? 'tab-data' : 'tab-split');
      if (tab && tab.getAttribute('aria-selected') !== 'true') tab.click();
    }
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search + '#' + v);
    size(); zoom(); tall();
    const frame = v === 'user' && state.base ? live : replay;
    if (frame.contentWindow) frame.contentWindow.dispatchEvent(new Event('resize'));     /* the map fits its new width */
  }
  pills.forEach((b) => b.addEventListener('click', () => mode(b.dataset.mode)));
  window.addEventListener('resize', () => { size(); zoom(); tall(); });
  mode(now);

  /* ---- the live network: its address, taken as the page takes one (a web address with no sign-in), and its first answer */
  function address(given) {
    let at = null;
    try { at = new URL(given); } catch (e) { return null; }
    return (at.protocol === 'http:' || at.protocol === 'https:') && !at.username && !at.password ? at.origin + at.pathname.replace(/\/+$/, '') : null;
  }
  function get(url) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), ASK_MS);
    return fetch(url, { cache: 'no-store', credentials: 'omit', redirect: 'error', signal: stop.signal })
      .then((r) => { if (!r.ok) throw new Error('status ' + r.status); return r.json(); }).finally(() => clearTimeout(timer));
  }
  const start = (j) => (j && j.v2 && j.v2.timeline && typeof j.v2.timeline.t0 === 'string' ? j.v2.timeline.t0 : '');
  const given = new URLSearchParams(location.search).get('live');
  const ready = (given ? Promise.resolve(given) : get('live.json').then((j) => (j && typeof j.live === 'string' ? j.live : null)))
    .then((found) => { const at = found && address(found); return at ? get(at + '/live/state.json?since=0').then((j) => ({ base: at, t0: start(j) })) : null; })
    .catch(() => null)
    .then((got) => {
      if (got) { state.base = got.base; state.t0 = got.t0; }
      document.body.dataset.feed = got ? 'live' : 'recorded';
      mode(now);
      return state.base;
    });

  /* ---- the dataset time on the live page's screen, "2025-01-28 18:30", or null while it shows none. A moment that is not the
          newest holds its own quarter-hour, so the panel stops with the map when Auto is off; on the newest the page's bar says
          the clock, and the time is read from there. Both are counted from the timeline's first quarter-hour (t0), which is
          asked again when a moment's own words no longer agree with it. */
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], TIME = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)$/;
  const two = (x) => String(x).padStart(2, '0');
  function day(tq) { const m = TIME.exec(state.t0); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + tq * QUARTER_MS) : null; }
  function tsOf(tq) { const d = day(tq); return d ? d.getUTCFullYear() + '-' + two(d.getUTCMonth() + 1) + '-' + two(d.getUTCDate()) + ' ' + two(d.getUTCHours()) + ':' + two(d.getUTCMinutes()) : null; }
  function said(tq) { const d = day(tq); return d ? DAYS[d.getUTCDay()] + ' ' + two(d.getUTCHours()) + ':' + two(d.getUTCMinutes()) : ''; }
  let renewing = false;
  function renew() {
    if (renewing) return;
    renewing = true;
    get(state.base + '/live/state.json?since=0').then((j) => { state.t0 = start(j) || state.t0; }).catch(() => {}).then(() => setTimeout(() => { renewing = false; }, ASK_MS));
  }
  function screen() {
    const doc = inside(live), FG = live.contentWindow && live.contentWindow.FG;
    if (!state.base || !doc || !FG || !FG.live || !FG.live.state().on) return null;
    const m = FG.moment(), story = FG.story();
    if (m && m.t && m.t !== said(m.tq)) { renew(); return null; }
    if (m && story && FG.S.m < story.moments.length - 1) return tsOf(m.tq);
    const clock = doc.querySelector('.lv-clock'), words = clock ? clock.textContent.trim() : '';
    for (let tq = 0; words && tq <= LAST_TQ; tq++) if (said(tq) === words) return tsOf(tq);
    return null;
  }

  return { ready, screen, narrow, get base() { return state.base; } };
})();
