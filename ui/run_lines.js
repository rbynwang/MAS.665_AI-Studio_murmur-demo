/* One row of a node's record, as the terminal prints it: labelled lines, each [label, text, tone]. Every text is the row's own
   field, whole: a figure as the record holds it, an object as JSON. A kind this file doesn't know is printed field by field.
   An `act` row's guard lines are the lines of the guard's code that ran for that call, as the record keeps them (file, line, text). */
window.RunLines = (function () {
  'use strict';
  const J = (v) => JSON.stringify(v);
  const has = (v) => v !== undefined && v !== null && v !== '' && v !== false && !(Array.isArray(v) && !v.length) && !(typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
  const call = (c) => c.name + '(' + Object.entries(c.args || {}).filter(([, v]) => v !== '').map(([k, v]) => k + '=' + J(v)).join(', ') + ')';
  const devices = (d) => Object.entries(d).map(([name, v]) => name + ' ' + v.can_give_kw + ' kW').join(', ');

  function guard(lines) {                       /* the code that ran, with a line where it steps into another function */
    const out = []; let fn = null;
    lines.forEach((g) => {
      if (g.fn !== fn) { fn = g.fn; out.push(['', 'def ' + g.fn + ' · ' + g.file, 'fn']); }
      out.push([String(g.line), ' '.repeat(Math.max(0, g.indent - 4)) + g.text.replace(/\s{3,}#/, '  #'), 'code']);     /* the code's long gap before a comment, closed up */
    });
    return out;
  }

  const KINDS = {
    new_run: () => [['', 'a new run begins']],
    step: (r) => [['', [r.step, r.state, r.sale && 'sale ' + r.sale].filter(Boolean).join(' · ')]],
    step_io: (r) => [['step', r.step], ['in', J(r.inputs)], ['out', J(r.outputs)]],
    decision: (r) => [['by', (r.by || r.model) + ' · ' + r.ms + ' ms · tier ' + r.tier], ['why', r.why], ['note', r.text], ['offered', has(r.shortlist) && r.shortlist.join(', ')],
      ['answer', J(r.answer)], ['owed', r.owed_kw ? r.owed_kw + ' kW' : ''], ['default', has(r.default) && J(r.default)], ['changed', r.changed === undefined ? '' : String(r.changed)]],
    receipt: (r) => [['point', r.point + ' · by ' + r.by], ['asked', J(r.asked)], ['rule', J(r.rule)], ['chose', J(r.chose)], ['flags', has(r.flags) && r.flags.join('; ')],
      ['less', 'than the rule: ' + r.less_than_rule], ['reason', r.reason], ...(r.facts || []).map((f) => ['fact', f.says]), ['told', r.told]],
    model: (r) => [['model', r.model.name + ' · digest ' + r.model.digest], ['options', J(r.options)], ['system', r.system], ['text', r.text], ['tools', (r.tools || []).join(', ')],
      ...((r.answer.calls || []).map((c) => ['answer', call(c), 'ok'])), ['said', r.answer.text], ['error', r.answer.error],
      ['took', r.answer.ms + ' ms · ' + r.answer.tokens.in + ' tokens in, ' + r.answer.tokens.out + ' out']],
    told: (r) => [['to', r.to + ' · ' + r.point], ['text', r.text, 'ok']],
    started: (r) => [['key', r.key]],
    finished: (r) => [['key', r.key], ['result', J(r.result)]],
    act: (r) => [['call', r.tool + '(' + J(r.args) + ')'], ['who', J(r.who)], ['window', r.start + ' to ' + r.end], ['devices', devices(r.inputs.devices)], ['owed', r.inputs.owed_kw + ' kW'],
      ['guard', 'before: ' + J(r.guard_before)], ...guard(r.guard_lines || []), ['policy', J(r.policy) + ' · version ' + r.policy_version], ['seal', J(r.seal)],
      ['command', J(r.command)], ['driver', J(r.driver)], ['answer', J(r.answer), 'ok']],
    tool: (r) => [['tool', r.tool + ' · by ' + r.who + ' · ' + r.step], ['args', J(r.args)], ['result', J(r.result)]],
    report: (r) => [['by', r.by + ' · sale ' + r.sale], ['summary', r.summary], ...(r.facts || []).map((f) => ['fact', f.label + ': ' + f.text])],
  };
  const HEAD = new Set(['n', 'kind', 'node', 'ts', 'hash', 'prev']);
  const other = (r) => Object.entries(r).filter(([k]) => !HEAD.has(k)).map(([k, v]) => [k, typeof v === 'string' ? v : J(v)]);

  function lines(row) { return (KINDS[row.kind] || other)(row).filter(([, text]) => has(text)); }
  return { lines };
})();
