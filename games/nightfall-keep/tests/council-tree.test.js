// The council tree: each decree knows whether it is bought, choosable, too dear or locked, and the panel opens on a choice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { councilFocus, councilStatus } from '../src/sim/council.js';

test('council tree: status of each decree follows points and prerequisites', () => {
  const state = createState(1, 'normal', 'graupass');
  state.council.points = 0;
  assert.equal(councilStatus(state, 'tax'), 'poor');
  assert.equal(councilStatus(state, 'trade'), 'locked');
  assert.equal(councilFocus(state), 'tax');
  state.council.points = 1;
  assert.equal(councilStatus(state, 'tax'), 'open');
  assert.equal(councilStatus(state, 'blessing'), 'open');
  assert.ok(applyAction(state, { type: 'buyDecree', id: 'tax' }).ok);
  assert.equal(councilStatus(state, 'tax'), 'bought');
  assert.equal(councilStatus(state, 'trade'), 'poor');
  // No points left: the panel opens on the first decree to save for.
  assert.equal(councilFocus(state), 'trade');
  state.council.points = 1;
  assert.equal(councilFocus(state), 'armory');
});

test('council tree: every branch has its own colour', () => {
  const ids = CONFIG.council.branches.map(b => b.id);
  assert.deepEqual(ids, ['economy', 'military', 'magic']);
  for (const id of ids) assert.match(THEME.council[id].color, /^#[0-9a-f]{6}$/);
});
