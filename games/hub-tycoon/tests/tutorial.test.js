import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { createNewGame } from '../src/sim/state.js';
import { CITY } from '../src/sim/geo.js';
import { advanceTutorial, gestureFrame, tutorialCities, tutorialGesture, tutorialStep, tutorialSteps, tutorialTarget, tutorialText } from '../src/tutorial.js';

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

test('the map shows each step as a gesture: drag between the two cities, then tap the destination', () => {
  const state = createNewGame('alpine', 1);
  const meta = { step: 0 };
  const [a, b] = tutorialCities(state);
  assert.deepEqual(tutorialGesture(meta, state), { from: a, to: b, tap: false });
  assert.ok(applyAction(state, { type: 'openRoute', a: b, b: a }).ok);
  assert.equal(tutorialGesture(meta, state), null, 'a drawn route ends the drag gesture');
  advanceTutorial(meta, state, 'route');
  assert.deepEqual(tutorialGesture(meta, state), { from: null, to: a, tap: true }, 'tap where the player flew to');
  advanceTutorial(meta, state, 'watch');
  assert.equal(tutorialGesture(meta, state), null);
  assert.equal(tutorialGesture({ step: 0 }, createNewGame('transatlantic', 1)), null);
});

test('the finger glides in 1.2 s with ease-in-out, rests 0.6 s and fades in and out', () => {
  const { glideSeconds, pauseSeconds } = CONFIG.tutorial.gesture;
  assert.equal(glideSeconds, 1.2);
  assert.equal(pauseSeconds, 0.6);
  const at = (s) => gestureFrame(s, { progress: 0, alpha: 0 });
  assert.equal(at(0).progress, 0);
  assert.equal(at(0).alpha, 0, 'nothing pops in from nowhere');
  assert.ok(Math.abs(at(glideSeconds / 2).progress - 0.5) < 1e-9);
  assert.ok(at(glideSeconds / 4).progress < 0.25, 'slow start');
  assert.ok(at(glideSeconds * 3 / 4).progress > 0.75, 'slow end');
  assert.equal(at(glideSeconds / 2).alpha, 1);
  assert.equal(at(glideSeconds + pauseSeconds / 2).progress, 1, 'rests at the target');
  assert.ok(at(glideSeconds + pauseSeconds - 0.01).alpha < 0.1, 'fades out before the next loop');
  assert.ok(Math.abs(at(glideSeconds + pauseSeconds + 0.3).progress - at(0.3).progress) < 1e-9, 'repeats');
});

test('step 2 is one short line that names the city the finger taps (QA 16.12.)', () => {
  const state = createNewGame('alpine', 1);
  const meta = { step: 0 };
  const [a, b] = tutorialCities(state);
  assert.ok(tutorialText(meta, state).includes(CITY[a].name) && tutorialText(meta, state).includes(CITY[b].name));
  assert.ok(applyAction(state, { type: 'openRoute', a: b, b: a }).ok);
  advanceTutorial(meta, state, 'route');
  const text = tutorialText(meta, state);
  assert.ok(text.startsWith('Tippe auf ' + CITY[a].name + '.'), text);
  assert.ok(text.length <= 60, 'no wall of text right after the first flight');
  advanceTutorial(meta, state, 'watch');
  assert.equal(tutorialText(meta, state), null);
});
