// Code-Atlas Scheibe 22: the research window model lives in techmodel.js (pure reads of the match state).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { techModel, labRate, anyResearchable } from '../src/techmodel.js';

test('the research model lists offered nodes with a state and says what is missing', () => {
  const s = createState(1, 'rostfluss', 'normal', 'campaign');
  assert.equal(labRate(s, { perMinute: () => 5 }), null, 'no lab, no rate');
  assert.equal(anyResearchable(s), false, 'no FP at the start');
  const m = techModel(s, null);
  assert.equal(m.fp, 0);
  assert.equal(m.labs, 0);
  assert.ok(m.branches.length > 0 && m.total > 0);
  const states = new Set(['ok', 'done', 'soon', 'closed', 'locked', 'poor']);
  for (const br of m.branches) for (const n of br.nodes) {
    assert.ok(states.has(n.state), n.id);
    if (n.state === 'poor') assert.equal(n.missing, Math.ceil(n.cost - s.fp));
  }
  s.fp = 10_000;
  assert.equal(anyResearchable(s), true);
  assert.ok(techModel(s, 12).branches.some((br) => br.nodes.some((n) => n.state === 'ok')));
});
