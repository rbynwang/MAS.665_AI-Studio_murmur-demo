/* How the owner's panel (phone.js) gets its rows.

   Live, once the frame (restyle.js) has the network's answer: the panel asks <address>/live/home.json about once a second for
   the home's rows of the evening now playing ({node, label, run, seed, rows}, each row with at_ts, its dataset time). A row is
   shown only once the live page beside the panel has reached its time, so the panel never runs ahead of the map, and stops
   with it when Auto is off. Rows older than the time on screen, and the rows of the day before, are shown at once; the rows of
   the moment on screen come one by one. The home's context is drawn from seed at once and again from the run's own rows as
   they are shown. A new run starts the panel again. Each of the six grid events posts a viewer's tap to
   <address>/live/surprise, and the network's own answer is said where it was asked. The owner's note is not sent from here:
   the live network sends it itself, every evening at 17:00.

   With no live network: the one recorded run this page carries (data/home71_run.json) is played by the panel itself when the
   note is sent, a row every 280 ms. There is no model here, so a note the record doesn't hold can't be read, and the six grid
   events have no recorded run: the panel says so where they are chosen, and plays nothing it doesn't have.

   A network that answers later (the frame keeps asking, and says so through Preview.later) takes the record's place where the
   page stands: a recorded run that is playing stops, its rows are cleared, and the panel follows the live network from there. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const P = window.Panel, V = window.Preview;
  const ASK_MS = 1000, ROW_MS = 280, NOTE_AT = '17:00', STORE = 'murmur-viewer', TOKEN = /^[A-Za-z0-9_-]{16,64}$/;
  /* what the network answers a tap with, in the live page's own words for each */
  const SAID = { fire: 'Sent. The agents are recalculating.', vote: 'Your vote is in for the next event.', again: 'You have voted in this round.',
    done: 'All of tonight’s events are used.', closed: 'Events open while an evening is running.' };
  const plain = (s) => s.trim().replace(/^note\s+/i, '').replace(/^["“”']+|["“”']+$/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
  const F = { base: null, record: null, note: '', run: null, rows: [], seed: null, last: -1, down: false, busy: false, playing: false, played: false, timer: 0, id: null };

  /* ---- where a thing is said: under the tiles of the owner's view, or under the terminal's prompt */
  function tell(where, words, tone) { if (where === 'term') { $('meta-term').textContent = words; $('meta-term').dataset.tone = tone || ''; } else P.why(words, tone); }
  function noteText(text) {
    F.note = text; $('pick-text').textContent = text;
    const chip = $('cmds').querySelector('[data-note]') || $('cmds').insertBefore(document.createElement('button'), $('cmds').firstChild);
    chip.type = 'button'; chip.dataset.note = '1'; chip.textContent = 'note "' + text + '"'; chip.title = 'The owner’s note of this run';
    chip.onclick = () => { $('cmd').value = 'note "' + text + '"'; $('cmd').focus(); };
  }

  /* ---- live: the rows of the run now playing, shown as far as the live page's screen has come */
  function current() {                                    /* the run's own three rows once they are shown; until then the seed's */
    const own = P.pieces(F.rows.filter((r) => r.n <= F.last));
    return { sched: own.sched || F.seed.sched, fc: own.fc || F.seed.fc, act: own.act || F.seed.act };
  }
  function take(doc) {
    if (!doc || !doc.seed || !doc.seed.sched || !doc.seed.fc || !doc.seed.act) throw new Error('an answer with no seed');
    if (F.down) { F.down = false; P.warn(''); }
    if (doc.run !== F.run) { if (F.run !== null) P.reset(); F.run = doc.run; F.last = -1; }
    F.rows = Array.isArray(doc.rows) ? doc.rows : []; F.seed = doc.seed;
    $('label').textContent = doc.label; $('node').textContent = doc.node; $('prompt-node').textContent = doc.node + ' ▸';
    P.context(current());
    document.body.dataset.ready = '1';
  }
  function ask() {
    fetch(F.base + '/live/home.json', { cache: 'no-store', credentials: 'omit', redirect: 'error' }).then((r) => { if (!r.ok) throw new Error('status ' + r.status); return r.json(); }).then(take)
      .catch(() => { F.down = true; P.warn('The live network does not answer just now. The page keeps asking.'); })
      .then(() => setTimeout(ask, ASK_MS));
  }
  function tick() {
    const at = F.seed && V.screen();
    if (!at) return;
    P.time(at);
    for (;;) {
      const row = F.rows.find((r) => r.n > F.last), ts = row && (row.at_ts || row.ts || '');
      if (!row || ts > at || P.waits(row, F.rows)) break;
      F.last = row.n; P.row(row, F.rows);
      if (P.reads(row)) noteText(P.noteOf(F.rows).text);
      if (ts === at && ts.slice(0, 10) >= F.seed.sched.inputs.start.slice(0, 10)) break;     /* a row of the moment on screen: one each time */
    }
    P.context(current()); P.time(at);
  }

  /* this tab's own token, the one the live page in the frame makes and keeps too: it tells one viewer's vote from the next
     one's, and is sent to the live address only */
  function viewer() {
    if (F.id) return F.id;
    try { F.id = sessionStorage.getItem(STORE); } catch (e) { F.id = null; }
    if (!F.id || !TOKEN.test(F.id)) {
      const a = new Uint8Array(12); crypto.getRandomValues(a);
      F.id = Array.from(a, (x) => x.toString(16).padStart(2, '0')).join('');
      try { sessionStorage.setItem(STORE, F.id); } catch (e) { /* the token then lasts this page only */ }
    }
    return F.id;
  }
  function tap(kind, headline, number, where) {
    if (F.busy) return;
    F.busy = true; tell(where, 'Asking the live network…', 'ok');
    fetch(F.base + '/live/surprise', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Murmur-Viewer': viewer() }, body: JSON.stringify({ kind }),
      credentials: 'omit', redirect: 'error', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const did = j && typeof j.did === 'string' && Object.prototype.hasOwnProperty.call(SAID, j.did) ? j.did : null, took = did === 'fire' || did === 'vote';
        tell(where, did ? headline + ': ' + SAID[did] : 'The network did not take that.', took ? 'ok' : '');
        if (took) P.grid(did, headline, number, V.screen());
      })
      .catch(() => tell(where, 'No answer from the network.', ''))
      .then(() => { F.busy = false; });
  }
  function liveNote(where) {                              /* the note is the network's own to send: here it is only found */
    const said = P.exchange(), day = F.seed ? P.when(F.seed.sched.inputs.start.slice(0, 11) + NOTE_AT) : NOTE_AT;
    if (said) { tell(where, '', ''); said.scrollIntoView({ behavior: 'smooth', block: 'start' }); } else tell(where, 'The live network sends this note itself at ' + day + '. Your home’s answer appears in the conversation then.', 'ok');
  }
  function live(base) {
    F.base = base;
    $('rec').textContent = 'live'; $('rec').dataset.on = '1'; $('pill-term').textContent = 'live';
    $('pick-lab').textContent = 'Your note · runs live each evening at ' + NOTE_AT; $('pick-go').textContent = 'Show';
    $('grid-lab').textContent = 'TRIGGER ON THE LIVE GRID';
    $('note').disabled = true; $('note').placeholder = 'The live network sends your note at ' + NOTE_AT;
    $('composer').querySelector('button').disabled = true;
    $('cmd').placeholder = 'event weather';
    ask(); setInterval(tick, ROW_MS);
  }

  /* ---- no live network: the recorded run, played by the panel itself */
  function stamped(rows) {                                /* each row's dataset time: its own, or that of the next row that has one */
    let at = (rows.slice().reverse().find((r) => r.ts) || {}).ts || '';
    return rows.slice().reverse().map((r) => { at = r.ts || at; return Object.assign({}, r, { at_ts: at }); }).reverse();
  }
  function lock(on) { [$('note'), $('cmd')].forEach((i) => { i.disabled = on; }); document.querySelectorAll('.dock button').forEach((b) => { b.disabled = on; }); }
  function before() {                                     /* the day before the note is there at once */
    const rows = F.record.rows, cut = rows.findIndex(P.reads);
    rows.slice(0, cut).forEach((r) => P.row(r, rows));
    P.time(P.noteOf(rows).wish.from);
    return cut;
  }
  function play() {
    if (F.played) { P.reset(); P.context(P.pieces(F.record.rows)); }
    const rows = F.record.rows; let k = F.played ? before() : F.cut;
    F.playing = true; F.played = true; lock(true); P.open(false);
    (function next() {
      if (k >= rows.length) { F.playing = false; lock(false); return; }
      P.row(rows[k], rows); P.context(P.pieces(rows)); P.time(rows[k].at_ts); k += 1;
      F.timer = setTimeout(next, ROW_MS);
    })();
  }
  function upgrade(base) {                                /* the network answered after the page had started on the record */
    clearTimeout(F.timer); F.playing = false; lock(false);
    P.reset(); tell('term', '', '');
    live(base);
  }
  function recorded() {
    $('rec').textContent = 'recorded run';
    P.context(P.pieces(F.record.rows)); F.cut = before();
    document.body.dataset.ready = '1';
  }
  function send(text, where) {
    if (F.base) return liveNote(where);
    if (!plain(text)) return tell(where, 'Write a note first, or choose the recorded one.', '');
    if (plain(text) !== plain(F.note)) return tell(where, 'This page has no model to read a new note. It plays the one the record holds: “' + F.note + '”.', '');
    $('note').value = ''; $('cmd').value = ''; tell(where, '', '');
    if (!F.playing) play();
  }
  function event(kind, headline, number, where) {
    if (F.base) tap(kind, headline, number, where);
    else tell(where, '“' + headline + '” runs on the live network only. This page is showing one recorded run: the owner’s note.', '');
  }
  function command(text) {                                /* the terminal's prompt: event <kind>, or note <words> */
    const m = /^\s*event\s+(\w+)\s*$/i.exec(text), found = m && P.EVENTS.find(([kind]) => kind === m[1].toLowerCase());
    if (found) { $('cmd').value = ''; event(found[0], found[1], found[2], 'term'); } else if (m) tell('term', 'The six events are: ' + P.EVENTS.map(([kind]) => kind).join(', ') + '.', '');
    else send(text, 'term');
  }

  /* ---- start: the recorded run is read first (its note's words name the note's tile), then the frame says which it is */
  fetch('data/home71_run.json?v=7').then((r) => r.json()).then((doc) => {
    F.record = { node: doc.node, label: doc.label, rows: stamped(doc.rows) };
    P.begin(F.record, { event });
    noteText(P.noteOf(F.record.rows).text);
    $('pick-note').addEventListener('click', () => send(F.note, 'home'));
    $('composer').addEventListener('submit', (e) => { e.preventDefault(); send($('note').value, 'home'); });
    $('prompt').addEventListener('submit', (e) => { e.preventDefault(); command($('cmd').value); });
    return V.ready;
  }).then((base) => { if (base) return live(base); recorded(); V.later.then(upgrade); })
    .catch((e) => { P.warn('The recorded run could not be read: ' + e.message); document.body.dataset.ready = '0'; });
})();
