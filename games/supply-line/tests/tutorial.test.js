import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { guideStep, holdClock, matches, newTip } from '../src/tutorial.js';

test('guided construction is legal and affordable in sequence; wrong tiles never advance', () => {
  const state = createState(1);
  const meta = { step: 0 };
  for (const goal of CONFIG.tutorial) {
    assert.equal(guideStep(JSON.parse(JSON.stringify(meta))), goal);
    const action = { type: goal.action, building: goal.building, col: goal.col, row: goal.row };
    assert.ok(matches(goal, action));
    if (goal.building) assert.equal(matches(goal, {...action, col: -1}), false);
    if (goal.action !== 'inspectHQ' && !goal.choice) assert.ok(applyAction(state, action).ok);
    meta.step++;
  }
  assert.equal(guideStep(meta), undefined);
});
test('guide holds an expiring build phase; leaving resumes the normal clock', () => {
  const state = createState(2);
  state.countdown = 0.01;
  assert.ok(holdClock({step:2}, state, 0.05));
  assert.ok(!holdClock({step:CONFIG.tutorial.length}, state, 0.05));
  state.phase = 'wave';
  assert.ok(!holdClock({step:2}, state, 0.05));
});
test('disabled and repeated context tips are silent', () => {
  const meta = { tips:false, seen:[] };
  assert.ok(!newTip(meta, 'Labor'));
  meta.tips = true;
  assert.ok(newTip(meta, 'Labor'));
  assert.ok(!newTip(JSON.parse(JSON.stringify(meta)), 'Labor'));
});
