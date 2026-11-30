import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { advanceTutorial, tutorialStep, tutorialTarget } from '../src/tutorial.js';

test('the tutorial follows the first route and waits for a real monthly report', () => {
  const state = createState(17);
  const meta = { step: 0 };
  const advance = (event, routeId) => advanceTutorial(meta, state, event, routeId);
  assert.equal(advance('route'), false);
  assert.equal(advance('start'), true);
  assert.equal(advance('route'), false);
  assert.deepEqual(tutorialTarget(meta, state), { cities: ['BER', 'LON'] });
  const { routeId } = applyAction(state, { type: 'openRoute', a: 'BER', b: 'LON' });
  assert.equal(advance('route'), true);
  assert.equal(advance('selectRoute', routeId + 1), false);
  assert.equal(advance('selectRoute', routeId), true);
  assert.equal(advance('plane', routeId), true);
  assert.equal(advance('price', routeId), true);
  assert.equal(advance('passengers'), true);
  assert.equal(advance('report'), false);
  state.lastMonth = { no: 1 };
  assert.equal(advance('report'), true);
  assert.equal(meta.step, CONFIG.tutorial.steps.length);
  assert.equal(tutorialStep(meta, state), null);
});

test('Berlin–Paris ends the tutorial after inspecting passengers, ahead of the monthly report', () => {
  const state = createState(17, 'scenario');
  const { routeId } = applyAction(state, { type: 'openRoute', a: 'BER', b: 'PAR' });
  assert.ok(routeId);
  const meta = { step: 4 };
  assert.equal(tutorialStep(meta, state).event, 'passengers');
  assert.match(tutorialStep(meta, state).text, /Monatsbilanz/);
  assert.equal(advanceTutorial(meta, state, 'passengers'), true);
  assert.equal(tutorialStep(meta, state), null);
  assert.equal(state.lastMonth, null);
});
