import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { createNewGame } from '../src/sim/state.js';
import { advanceTutorial, tutorialCities, tutorialStep, tutorialSteps, tutorialTarget } from '../src/tutorial.js';

test('the tutorial has two short steps: draw the first route, then watch the first flight', () => {
  const state = createNewGame('free', 1);
  const meta = { step: 0 };
  assert.deepEqual(tutorialSteps(state).map(step => step.event), ['route', 'watch']);
  for (const { text } of CONFIG.tutorial.steps) {
    const sentences = text.split(/(?<=[.!?])\s+/);
    assert.ok(sentences.length <= 2, text);
    assert.ok(sentences.every(sentence => sentence.split(/\s+/).length <= 20), text);
  }
  assert.deepEqual(tutorialTarget(meta, state), { cities: tutorialCities(state) });
  assert.equal(advanceTutorial(meta, state, 'route'), false, 'the step needs a route');
  assert.ok(applyAction(state, { type: 'openRoute', a: 'BER', b: 'PAR' }).ok);
  assert.equal(advanceTutorial(meta, state, 'watch'), false, 'steps advance in order');
  assert.equal(advanceTutorial(meta, state, 'route'), true);
  assert.equal(tutorialStep(meta, state).event, 'watch');
  assert.equal(tutorialTarget(meta, state), null);
  assert.equal(advanceTutorial(meta, state, 'watch'), true);
  assert.equal(tutorialStep(meta, state), null);
});

test('chapters guide to their own first cities and the Atlantic chapter has no tutorial', () => {
  assert.deepEqual(tutorialCities(createNewGame('free', 1)), CONFIG.tutorial.cities);
  assert.deepEqual(tutorialCities(createNewGame('alpine', 1)), CONFIG.scenarios.alpine.cities.slice(0, 2));
  assert.deepEqual(tutorialSteps(createNewGame('transatlantic', 1)), []);
  const over = createNewGame('free', 1);
  over.over = { reason: 'bankrupt', day: 1 };
  assert.equal(tutorialStep({ step: 0 }, over), null);
});
