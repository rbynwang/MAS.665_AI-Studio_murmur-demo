/* The demo page's frame. It holds the page itself (Murmur_NG_Agent_Network_v6_Split_View.html, untouched) twice: once as the
   recorded replay (the page's own Split view and Data view), and once in its own Live mode, asking the live network.
   It dresses both with the deck's colours (deck_theme.css), the map by names only (map_names.css) and the frame's own rules
   (page_frame.css, and page_phone.css for a phone), switches between the three views, fits the owner's panel to its column
   and flips the panel between its two views.

   The live network's address is the one in this page's link (?live=<address>) or, with none, the one in live.json beside it
   ({"live": "<address>"}). It is used only once its /live/state.json has answered; with no answer the page starts on the
   recorded run and keeps asking, and becomes the live page where it stands at the first answer. What the owner's panel
   shows is phone.js, and how it follows the network is follow.js. */
window.Preview = (function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const PAGE = 'Murmur_NG_Agent_Network_v6_Split_View.html', ASK_MS = 12000, AGAIN_MS = 4000, QUARTER_MS = 900000, LAST_TQ = 400;
  const SHEETS = [['deck-font', 'https://fonts.googleapis.com/css2?family=Cabin:wght@400;500;600;700&display=swap'], ['deck-theme', 'ui/deck_theme.css?v=7'],
    ['deck-names', 'ui/map_names.css?v=9'], ['deck-frame', 'ui/page_frame.css?v=11'], ['deck-phone', 'ui/page_phone.css?v=2']];
  const narrow = window.matchMedia('(max-width: 760px)');
  const state = { base: null, t0: '' };

  /* ---- the page in a frame, in the deck's colours */
  const replay = $('page'), live = $('live');
  const inside = (frame) => { try { return frame.contentDocument; } catch (e) { return null; } };
  function dress(frame) {
    const doc = inside(frame);
    if (!doc || !doc.head || !doc.getElementById('app') || doc.getElementById('deck-theme')) return;
    SHEETS.forEach(([id, href]) => {
      const link = doc.createElement('link'); link.id = id; link.rel = 'stylesheet'; link.href = new URL(href, location.href).href;
      link.addEventListener('load', () => frame.contentWindow.dispatchEvent(new Event('resize')));     /* the map fits itself again */
      doc.head.appendChild(link);
    });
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

  /* ---- the owner's panel: drawn for a column 500 wide and shown smaller, as one piece, in a narrower one; its two views.
          The page lays its map and its step panel side by side from 1180 wide, half each, so a narrower column shows it at
          that width, smaller (--z). A phone in the Live user view shows it at 1180 too, one half at a time, each half as wide
          as the phone (screens.js and narrow.css choose the half); the page's root then carries data-phone, which puts
          page_phone.css in force. In the other two views a phone shows the recorded page at the phone's own width. */
  const fit = $('fit'), sheet = $('sheet'), left = $('left'), WIDE = 1180;
  const halves = () => narrow.matches && now === 'user';
  function size() { sheet.style.setProperty('--s', Math.max(0.7, Math.min(1, fit.clientWidth / 500)).toFixed(4)); }
  function zoom() {
    const z = halves() ? left.clientWidth / (WIDE / 2) : narrow.matches ? 1 : Math.min(1, left.clientWidth / WIDE);
    [replay, live].forEach((f) => {
      f.style.setProperty('--z', z.toFixed(4));
      const doc = inside(f);
      if (doc && doc.documentElement) doc.documentElement.toggleAttribute('data-phone', halves());
    });
  }
  const tabs = [...document.querySelectorAll('#views button')];
  function view(v) { $('view-home').hidden = v !== 'home'; $('view-term').hidden = v !== 'term'; tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v))); }
  tabs.forEach((b) => b.addEventListener('click', () => view(b.dataset.view)));

  /* ---- the three views. Split view and Data view are the recorded page's own: its own tab is pressed. Live user is the page's
          Live view, whole (its map, its step panel, its bar and timeline), with the owner's panel beside it; with no live
          network it is the recorded page with the panel beside it. The live page is loaded once the network has answered. */
  const MODES = ['split', 'data', 'user'], pills = [...document.querySelectorAll('#modes button')];
  let now = MODES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'user';
  /* The live page plays by itself: its Auto is on from the start. The recorded page starts with Auto off and waits for Next,
     so in Live user with no live network its Auto is pressed for the reader, once. The page makes itself ready a moment after
     its frame has loaded (FG.ready), so the press waits for that, asking again for up to 20 seconds. */
  const PLAY_MS = 250, PLAY_TRIES = 80;
  let played = false, tries = 0, again = 0;
  function play() {
    if (played || now !== 'user' || document.body.dataset.feed !== 'recorded') return;
    const doc = inside(replay), auto = doc && doc.getElementById('b-auto'), FG = doc && replay.contentWindow.FG;
    clearTimeout(again);
    if (!auto || !FG || !FG.ready) { if (tries++ < PLAY_TRIES) again = setTimeout(play, PLAY_MS); return; }
    played = true;
    if (!FG.S.auto) auto.click();
  }
  function rest() {                                       /* the live page takes the recorded one's place: its Auto, if this pressed it, is let go */
    clearTimeout(again);
    const doc = inside(replay), auto = doc && doc.getElementById('b-auto'), FG = doc && replay.contentWindow.FG;
    if (played && now === 'user' && auto && FG && FG.S.auto) auto.click();
    played = true;
  }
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
    size(); zoom();
    const frame = v === 'user' && state.base ? live : replay;
    if (frame.contentWindow) frame.contentWindow.dispatchEvent(new Event('resize'));     /* the map fits its new width */
    play();
  }
  pills.forEach((b) => b.addEventListener('click', () => mode(b.dataset.mode)));
  window.addEventListener('resize', () => { size(); zoom(); });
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
  const first = (at) => get(at + '/live/state.json?since=0');
  function found(at, j) { state.base = at; state.t0 = start(j); document.body.dataset.feed = 'live'; }
  /* An address that did not answer the first time (a link that was reconnecting, say) is asked again every AGAIN_MS for as
     long as the page is open. The first answer that names the timeline's start makes this the live page where it stands: the
     live frame is loaded (mode), the recorded page stops playing by itself, and the owner's panel is told (later). */
  let told = null;
  const later = new Promise((ok) => { told = ok; });
  function retry(at) {
    setTimeout(() => first(at).then((j) => { if (!start(j)) throw new Error('no timeline yet'); return j; })
      .then((j) => { found(at, j); rest(); mode(now); told(at); }, () => retry(at)), AGAIN_MS);
  }
  const given = new URLSearchParams(location.search).get('live');
  const ready = (given ? Promise.resolve(given) : get('live.json').then((j) => (j && typeof j.live === 'string' ? j.live : null)))
    .then((link) => { const at = link && address(link); return at ? first(at).then((j) => { found(at, j); return at; }, () => { retry(at); return null; }) : null; })
    .catch(() => null)
    .then((base) => {
      if (!base) document.body.dataset.feed = 'recorded';
      mode(now);
      return base;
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

  return { ready, later, screen, narrow, get base() { return state.base; } };
})();
