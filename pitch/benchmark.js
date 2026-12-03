/* The benchmark page's bars, points and table. Every one is drawn from RESULTS (assets/results_data.js: the file the deck's
   results_data.py writes from the repository's recorded runs, copied here unchanged), with the words and the arithmetic of the
   deck's results slide (scene5_results.js): without the community agent is grey, with it is the deck's blue, a shortfall is
   coral, and numbers stay in ink. Nothing counts up and no bar grows. The figures written in the page's own markup are
   checked against the same file: the body says "match" in data-figures, or names the ones that differ. */
(() => {
  'use strict';
  const A = RESULTS.sides.without, B = RESULTS.sides.with, DAYS = RESULTS.evenings, N = DAYS.length, SUM = RESULTS.totals, HOMES = RESULTS.home_usd.homes;
  const $ = (id) => document.getElementById(id);
  const num = (v, digits = 0) => v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const stamp = (id) => $(id).content.firstElementChild.cloneNode(true);
  const put = (root, field, words) => { root.querySelector(`[data-f="${field}"]`).textContent = words; };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = (iso) => { const [year, month, d] = iso.split('-').map(Number); return `${d} ${MONTHS[month - 1]} ${year}`; };
  const short = (row) => (row.kept ? 'kept in full' : `${num(-row.miss_pct, 1)}% short`);
  const top = (v) => Math.ceil(v / 5) * 5;

  /* ---- the figures written in the page, against the file */
  const WRITTEN = { with: `${num(-B.miss_pct, 1)}%`, without: `${num(-A.miss_pct, 1)}%`, evenings: String(N), members: `${HOMES} + 2`, runs: String(RESULTS.runs),
    mwh: `${num(SUM.delivered_mwh)} MWh`, community: `$${num(SUM.members_usd)}`, share: `${SUM.members_share_pct}% of what the buyers pay`,
    home: `$${num(SUM.home_avg_usd)}`, range: `from $${num(SUM.home_min_usd)} to $${num(SUM.home_max_usd)} across the ${HOMES}` };
  const differ = Object.entries(WRITTEN).filter(([key, words]) => { const e = document.querySelector(`[data-is="${key}"]`); return !e || e.textContent !== words; }).map(([key]) => key);
  document.body.dataset.figures = differ.length ? `differ: ${differ.join(' ')}` : 'match';
  if (differ.length) console.error(`Figures written in the page differ from results_data.js: ${differ.join(', ')}`);

  /* ---- promised and delivered: one bar a side, both to one scale, where the longest promise nearly fills the track */
  const KW = 100 / (A.promised_kw * 1.02), pd = $('pd'), same = $('same');
  const side = (s, name, key) => {
    const row = stamp('t-pd');
    row.dataset.side = key;
    put(row, 'name', name);
    row.querySelector('.done').style.width = `${(s.delivered_kw * KW).toFixed(3)}%`;
    row.querySelector('.gap').style.width = `${(Math.max(0, s.promised_kw - s.delivered_kw) * KW).toFixed(3)}%`;
    put(row, 'pct', `${num(-s.miss_pct, 1)}%`);
    put(row, 'short', `short of the ${num(Math.round(s.promised_kw))} kW promised`);
    put(row, 'done', `delivered ${num(Math.round(s.delivered_kw))} kW`);
    return row;
  };
  pd.insertBefore(side(B, 'With the community agent', 'with'), same);      // the talk names it first
  pd.appendChild(side(A, 'Without the community agent', 'without'));
  pd.style.setProperty('--same', (B.delivered_kw * KW / 100).toFixed(5));  // one hairline through both delivered ends

  /* ---- the summary: two comparisons, each on its own scale (they are in different units) */
  const TIMES = ['', 'the same', 'half', 'three times smaller', 'four times smaller', 'five times smaller', 'six times smaller', 'seven times smaller', 'eight times smaller', 'nine times smaller'];
  [['Short of the promise', `mean of the ${N} evenings`, -A.miss_pct, -B.miss_pct, top(-A.miss_pct), (v) => `${num(v, 1)}%`, TIMES[Math.min(9, Math.round(A.miss_pct / B.miss_pct))] || 'far smaller'],
    ['Evenings kept in full', `of ${N}`, A.kept, B.kept, N, (v) => String(Math.round(v)), `from ${A.kept || 'none'} to ${B.kept}`]].forEach(([name, unit, a, b, most, words, says]) => {
    const row = stamp('t-sum');
    put(row, 'name', name); put(row, 'unit', unit); put(row, 'says', says);
    [['without', a], ['with', b]].forEach(([key, v]) => {
      const line = row.querySelector(`p[data-side="${key}"]`);
      line.firstElementChild.style.width = `${(v / most * 78).toFixed(2)}%`;
      line.lastElementChild.textContent = words(v);
    });
    $('sum').appendChild(row);
  });

  /* ---- evening by evening: for each evening a grey point (without) and a blue one (with), joined by a hairline */
  const NS = 'http://www.w3.org/2000/svg';
  const draw = (tag, attrs, words) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (words != null) e.textContent = words; return e; };
  const plot = $('plot'), W = 960, LEFT = 46, RIGHT = 10, TOP = 76, BASE = 320,       /* the room above the points is the tip's */
    STEP = (W - LEFT - RIGHT) / N;
  const most = top(Math.max(...A.rows.map((r) => -r.miss_pct), ...B.rows.map((r) => -r.miss_pct)));
  const x = (i) => LEFT + (i + 0.5) * STEP, y = (pct) => BASE - (pct / most) * (BASE - TOP);
  for (let v = 0; v <= most; v += 5) {
    plot.appendChild(draw('line', { x1: LEFT, x2: W - RIGHT, y1: y(v), y2: y(v), class: v ? 'grid' : 'base' }));
    plot.appendChild(draw('text', { x: LEFT - 8, y: y(v) + 4, class: 'tick', 'text-anchor': 'end' }, `${v}%`));
  }
  const months = [];                                   // the evenings of each month, in the file's order
  DAYS.forEach((iso, i) => { const m = Number(iso.slice(5, 7)) - 1, last = months[months.length - 1]; if (last && last.m === m) last.to = i; else months.push({ m, from: i, to: i }); });
  months.forEach((g, k) => {
    if (k) plot.appendChild(draw('line', { x1: LEFT + g.from * STEP, x2: LEFT + g.from * STEP, y1: TOP - 6, y2: BASE + 8, class: 'month' }));
    plot.appendChild(draw('text', { x: (x(g.from) + x(g.to)) / 2, y: BASE + 28, class: 'tick', 'text-anchor': 'middle' }, MONTHS[g.m]));
  });
  const tip = $('tip'), chart = $('chart');
  const groups = DAYS.map((iso, i) => {
    const a = A.rows[i], b = B.rows[i];
    const g = draw('g', { class: 'ev', tabindex: 0, role: 'img', 'aria-label': `${day(iso)}. Without the community agent: ${short(a)}. With it: ${short(b)}.` });
    g.appendChild(draw('rect', { x: x(i) - STEP / 2, y: TOP - 10, width: STEP, height: BASE - TOP + 20, class: 'hit' }));
    g.appendChild(draw('line', { x1: x(i), x2: x(i), y1: y(-a.miss_pct), y2: y(-b.miss_pct), class: 'join' }));
    g.appendChild(draw('circle', { cx: x(i), cy: y(-a.miss_pct), r: 4.5, class: 'dot', 'data-side': 'without' }));
    g.appendChild(draw('circle', { cx: x(i), cy: y(-b.miss_pct), r: 4.5, class: 'dot', 'data-side': 'with' }));
    const show = () => {
      tip.children[0].textContent = day(iso);
      tip.children[1].textContent = `without the community agent: ${short(a)}`;
      tip.children[2].textContent = `with it: ${short(b)}`;
      tip.hidden = false;
      const box = chart.getBoundingClientRect(), at = g.getBoundingClientRect(), half = tip.offsetWidth / 2 + 6;
      tip.style.left = `${Math.min(Math.max(at.left + at.width / 2 - box.left, half), box.width - half)}px`;
    };
    const hide = () => { tip.hidden = true; };
    g.addEventListener('pointerenter', show); g.addEventListener('focus', show);
    g.addEventListener('pointerleave', hide); g.addEventListener('blur', hide);
    plot.appendChild(g);
    return g;
  });
  document.body.dataset.evenings = String(groups.length);

  /* ---- the same evenings as a table */
  DAYS.forEach((iso, i) => {
    const tr = stamp('t-tr'), a = A.rows[i], b = B.rows[i];
    [day(iso), num(a.promised_kw, 1), num(a.delivered_kw, 1), short(a), num(b.promised_kw, 1), num(b.delivered_kw, 1), short(b)].forEach((words, k) => { tr.children[k].textContent = words; });
    $('rows').appendChild(tr);
  });
})();
