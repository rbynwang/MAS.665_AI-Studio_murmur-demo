/* What the owner's panel shows, all of it read from the rows of one home's run, one row at a time as follow.js hands them over:
     - the home's context: its calendar reading (step 1), its forecast (step 2) and its devices as its first device call read them
     - the owner's note, once its four rows are there: the model's reading, the hold code set, what the home told the owner and
       the plan made again; then the evening: the guard's record before each device call, each change, and the report
     - what can be started, at the foot: the owner's note and the six grid events
     - the terminal: the same rows, printed whole (run_lines.js)
   Nothing here asks any address, and no word is made up for a row that has not come. */
window.Panel = (function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const stamp = (id) => $(id).content.firstElementChild.cloneNode(true);
  const narrow = window.Preview.narrow;
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const when = (ts) => DAYS[new Date(ts.slice(0, 10) + 'T12:00:00').getDay()] + ' ' + ts.slice(11, 16);
  const mean = (a) => (a.reduce((s, v) => s + v, 0) / a.length).toFixed(1);
  const WISH = { keep_battery_full: 'keep the battery full', keep_car_ready: 'keep the car ready', keep_house_as_is: 'keep the house as it is',
    keep_hot_water: 'keep the hot water', keep_machines_on: 'keep the machines on', keep_lights_on: 'keep the lights on' };
  /* the six grid events: the live page's own headline for each, and the number the audience's preset carries */
  const EVENTS = [['battery_low', 'A battery runs low', 'to 10%'], ['car_now', 'An owner needs the car now', ''], ['weather', 'The weather changes', 'sun at a fifth'],
    ['building_need', 'A building needs its power back', ''], ['emergency', 'A grid emergency is called', '20 kW'], ['battery_fault', 'A battery fails', '']];
  const S = { sale: '', end: '', note: null, reading: false, kept: false, list: null, exchange: null, open: true, hand: false, drawn: '' };

  /* ---- small pieces */
  /* the newest at the foot of its own box. On a phone the owner's view is part of the page, which is left where the reader is */
  const down = (box) => { if (box.id === 'lines' || !narrow.matches) box.scrollTop = box.scrollHeight; };
  function warn(words, tone) { [$('meta'), $('meta-term')].forEach((m) => { m.textContent = words; m.dataset.tone = tone || ''; }); }
  function why(words, tone) { $('why').textContent = words; $('why').dataset.tone = tone || ''; $('why').hidden = !words; }
  /* what can be started: large tiles, or small chips that leave the glass to the conversation. "Scenarios" switches between
     the two. Until the reader has pressed it, the tiles are large while the conversation is empty and small once it has begun.
     On a phone they are always large. */
  function lay() { const on = S.open || narrow.matches; $('start').dataset.small = on ? '' : '1'; $('more').setAttribute('aria-expanded', String(on)); }
  function say(node) { $('talk').appendChild(node); if (S.open && !S.hand) { S.open = false; lay(); } down($('scroll')); return node; }
  function open(on) { S.open = on; why(''); lay(); down($('scroll')); }
  function pill(words, tone) { $('pill').textContent = words; $('pill').dataset.tone = tone || ''; }
  /* the dataset time the panel stands at: its clock, and where the evening's sale is */
  function time(ts) {
    $('clock').textContent = when(ts); $('net-clock').textContent = when(ts); $('clock-term').textContent = ts.slice(5);
    if (S.reading) pill('Reading your note', 'busy'); else if (S.end && ts >= S.end) pill('Sale over', 'done'); else if (S.sale && ts >= S.sale) pill('Selling now'); else pill('Sale tonight');
  }
  function emit(row) {                                    /* one row of the record into the terminal */
    const box = stamp('t-row'); box.dataset.kind = row.kind;
    box.querySelector('b').textContent = '#' + row.n + ' ' + row.kind; box.querySelector('i').textContent = row.ts || '';
    window.RunLines.lines(row).forEach(([label, text, tone]) => { const p = stamp('t-rl'); if (tone) p.dataset.k = tone; p.querySelector('i').textContent = label; p.querySelector('span').textContent = text; box.appendChild(p); });
    $('lines').appendChild(box); down($('lines'));
  }

  /* ---- the home's context, from three rows: its calendar reading, its forecast and its first device call */
  function pieces(rows) {
    const io = (step) => rows.find((r) => r.kind === 'step_io' && r.step === step);
    return { sched: io('1 read schedule'), fc: io('2 forecast'), act: rows.find((r) => r.kind === 'act') };
  }
  function context(c) {
    const key = [c.sched.n, c.fc.n, c.act.n, S.kept].join(' ');
    S.sale = c.sched.inputs.start; S.end = c.sched.inputs.end;
    if (key === S.drawn) return;
    S.drawn = key;
    const d = c.act.inputs.devices;
    $('cal-when').textContent = 'read ' + when(c.sched.ts) + ', for the evening after';
    $('cal-what').textContent = when(S.sale) + ' to ' + S.end.slice(11) + ': ' + (c.sched.outputs.blocks_in_window ? c.sched.outputs.blocks_in_window + ' booked' : 'nothing booked');
    $('dev-count').textContent = Object.keys(d).length + ' devices';
    $('knows').replaceChildren();
    [['battery', 'Battery', d.battery.soc_pct + '%, can give ' + d.battery.can_give_kw.toFixed(2) + ' kW'],
      ['heat', d.cool.mode === 'heating' ? 'Heating' : 'Cooling', (d.cool.running ? 'on' : 'off') + ', may ease by up to ' + d.cool.limit_c + ' °C'],
      ['water', 'Hot water', 'tank at ' + d.water.tank_f + ' °F'], ['car', 'Car', d.car.status],
      ['evening', 'This evening', 'the house will use ' + c.fc.outputs.load_kw.toFixed(2) + ' kW']].forEach(([name, label, value]) => {
      const row = stamp('t-know'); row.dataset.key = name; row.querySelector('span').textContent = label; row.querySelector('b').textContent = value; $('knows').appendChild(row);
    });
    if (S.kept) { const b = $('knows').querySelector('[data-key="battery"]'), tag = document.createElement('em'); tag.className = 'tag'; tag.textContent = 'kept full: your note'; b.dataset.kept = '1'; b.querySelector('b').appendChild(tag); }
    $('knows-src').textContent = 'devices as read ' + when(c.act.inputs.ts) + ' · forecast made ' + when(c.fc.ts);
  }

  /* ---- the note's own rows: the model's reading, code's decision, what the owner was told, the receipt of the new plan.
          None is shown before all four are there. */
  const reads = (r) => r.kind === 'model' && (r.tools || []).includes('set_owner_wish');
  function noteOf(rows) {
    const at = rows.findIndex(reads), next = (test) => (at < 0 ? null : rows.slice(at).find(test));
    const n = { model: rows[at], decision: next((r) => r.kind === 'decision' && r.note_key), told: next((r) => r.kind === 'told' && r.point === 'note'),
      receipt: next((r) => r.kind === 'receipt' && r.point === 'note') };
    if (!n.model || !n.decision || !n.told || !n.receipt) return null;
    n.text = n.decision.text; n.wish = n.decision.answer[0];
    return n;
  }
  const waits = (row, rows) => reads(row) && !noteOf(rows);
  function hop(title, words, code, source) {
    if (!S.list) S.list = say(stamp('t-path')).querySelector('ol');
    const li = stamp('t-hop'); li.querySelector('b').textContent = title; li.querySelector('p').textContent = words; li.querySelector('code').textContent = code; li.querySelector('i').textContent = source;
    S.list.appendChild(li); down($('scroll'));
  }
  function mine(n) {                                      /* the owner's own words */
    const head = stamp('t-day'); head.textContent = when(n.wish.from); S.exchange = say(head);
    const me = stamp('t-me'); me.textContent = n.text; say(me);
    S.reading = true; pill('Reading your note', 'busy');
  }
  function tonight(when_, words, kind) {
    let box = $('talk').querySelector('.line'); if (!box) box = say(stamp('t-line')).querySelector('.line');
    const ev = stamp('t-ev'); ev.dataset.kind = kind; ev.querySelector('i').textContent = when_; ev.querySelector('p').textContent = words; box.appendChild(ev); down($('scroll'));
  }
  /* a grid event this viewer sent, or voted for, said in the conversation at the time on screen */
  function grid(did, headline, number, ts) {
    const g = stamp('t-grid');
    g.querySelector('i').textContent = (ts ? when(ts) + ' · ' : '') + (did === 'fire' ? 'you sent a grid event' : 'you voted for the next grid event');
    g.querySelector('p').textContent = headline + (number ? ' · ' + number : '');
    say(g);
  }

  /* ---- one row of the run: into the terminal, and on the owner's screen what it means to the owner */
  function row(r, rows) {
    emit(r);
    if (!S.note && reads(r)) S.note = noteOf(rows);
    const n = S.note, at = r.at_ts || r.ts || '';
    if (n && r.n === n.model.n) {
      const a = r.answer, c = a.calls[0];
      mine(n);
      hop('The home’s own model reads your words', 'It is given the day and the time, your words, and what a note can ask. “' + c.args.reason + '”',
        c.name + ' · ' + c.args.wish + (c.args.until ? ' · until ' + c.args.until : ''), 'row ' + r.n + ' · ' + r.model.name + ' · ' + (a.ms / 1000).toFixed(1) + ' s · ' + a.tokens.in + ' tokens in, ' + a.tokens.out + ' out');
    } else if (n && r.n === n.decision.n) {
      hop('Code sets how long it holds', 'The model named the day. Code works out the hours.', n.wish.wish + ' · ' + when(n.wish.from) + ' to ' + when(n.wish.until), 'row ' + r.n + ' · decision');
    } else if (n && r.n === n.told.n) {
      return;                                             /* said under the plan it speaks of: the receipt is the next row */
    } else if (n && r.n === n.receipt.n) {
      hop('Code plans tonight again', 'With your wish kept, the plan gives ' + mean(r.chose.kw_per_half_hour) + ' kW on average. The rule’s plan gave ' + mean(r.rule.kw_per_half_hour) + '.',
        r.flags.join('; '), 'row ' + r.n + ' · receipt');
      const m = stamp('t-home'); m.querySelector('p').textContent = n.told.text;
      m.querySelector('[data-f="wish"]').textContent = WISH[n.wish.wish] || n.wish.wish; m.querySelector('[data-f="holds"]').textContent = 'until ' + when(n.wish.until);
      m.querySelector('[data-f="sale"]').textContent = mean(r.chose.kw_per_half_hour) + ' kW, was ' + mean(r.rule.kw_per_half_hour);
      say(m); S.reading = false; S.kept = true; pill('Sale tonight');
    } else if (S.sale && at.slice(0, 10) >= S.sale.slice(0, 10)) evening(r, at);
  }
  function evening(r, at) {                               /* the evening itself: the day of the sale */
    if (r.kind === 'receipt' && r.asked && r.asked.what_changed) {
      const k = (r.chose.open || []).length;
      tonight(when(at), r.asked.what_changed + ' Code opens ' + (k ? k + ' device call' + (k > 1 ? 's' : '') : 'no new device call') + ', and ' + r.chose.left_kw + ' kW stay uncovered.', k ? 'opening' : 'change');
    }
    if (r.kind === 'act') {
      const held = (r.guard_before.wishes || []).map((w) => w.wish + ' until ' + w.until);
      if (held.length) hop('The guard checks ' + r.args.target, 'Its record shows your wish in force before this device call.' + (r.tool === 'set_battery' ? '' : ' The call does not spend the battery.'),
        'wishes: ' + held.join('; '), 'row ' + r.n + ' · act · ' + (r.guard_lines || []).length + ' lines of the guard’s code ran');
      tonight(when(at), r.args.target + ': ' + r.answer.status + ', ' + r.answer.expected_kw + ' kW expected. The guard checked the call.', 'opening');
    }
    if (r.kind === 'model') tonight('', 'The home’s own model words the report: ' + ((r.answer.calls || [])[0] || { name: 'no call' }).name + ', ' + (r.answer.ms / 1000).toFixed(1) + ' s. Row ' + r.n + '.', 'change');
    if (r.kind === 'told') { const head = stamp('t-day'); head.textContent = when(at); say(head); const m = stamp('t-told'); m.querySelector('p').textContent = r.text; say(m); }
  }

  /* ---- a new run: the conversation, the terminal and the kept battery start again; the home's context is drawn by the caller */
  function reset() {
    S.note = null; S.reading = false; S.kept = false; S.list = null; S.exchange = null; S.drawn = '';
    $('talk').replaceChildren(); $('lines').replaceChildren();
    pill('Sale tonight'); why('');
    if (!S.hand) { S.open = true; lay(); }
  }
  /* the home's names, and the things that are there whatever the run is: the six events' tiles and the terminal's chips */
  function begin(doc, on) {
    $('label').textContent = doc.label; $('node').textContent = doc.node; $('prompt-node').textContent = doc.node + ' ▸';
    EVENTS.forEach(([kind, headline, number]) => {
      const b = stamp('t-pick'); b.querySelector('b').textContent = headline; b.querySelector('em').textContent = number;
      b.addEventListener('click', () => on.event(kind, headline, number, 'home'));
      $('picks').appendChild(b);
      const chip = document.createElement('button'); chip.type = 'button'; chip.textContent = 'event ' + kind; chip.title = headline;
      chip.addEventListener('click', () => on.event(kind, headline, number, 'term'));
      $('cmds').appendChild(chip);
    });
    $('more').addEventListener('click', () => { S.hand = true; open(!S.open); });
    narrow.addEventListener('change', lay);
    lay();
  }

  return { EVENTS, when, pieces, context, reads, noteOf, waits, row, reset, begin, time, grid, warn, why, open, exchange: () => S.exchange };
})();
