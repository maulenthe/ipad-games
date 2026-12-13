// QA 2026-12-01: the card „Tutorial 10/10 · Das Tutorial ist fertig“ stayed open for 4 waves and blocked every tip.
// The last card now closes by itself after a few seconds or when the next wave starts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { autoEnds, stepAt, stepCount, stepDone } from '../src/tutorial.js';

const last = stepAt(stepCount() - 1);

test('the last tutorial step closes by itself (time or next wave)', () => {
  assert.equal(last.id, 'done');
  assert.ok(last.auto && last.auto.seconds > 0 && last.auto.seconds <= 10, 'a few seconds');
  assert.equal(autoEnds(last, 0, 0), false, 'stays at first');
  assert.equal(autoEnds(last, last.auto.seconds - 0.1, 0), false);
  assert.equal(autoEnds(last, last.auto.seconds, 0), true, 'closes after the time');
  assert.equal(autoEnds(last, 1, 1), true, 'closes when the next wave starts');
  assert.equal(stepDone(last, { buildings: [], wave: 9 }), false, 'the button still works as before');
});

test('steps without auto never close by themselves', () => {
  for (let i = 0; i < stepCount() - 1; i++) assert.equal(autoEnds(stepAt(i), 999, 9), false, stepAt(i).id);
  assert.equal(autoEnds(null, 999, 9), false);
});

test('the coach flow ends the auto step and the tips come back (quiet only while the tutorial runs)', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const coach = readFileSync(new URL('../src/coachflow.js', import.meta.url), 'utf8'); // Code-Atlas Scheibe 25
  assert.match(coach, /autoEnds\(step, now - autoStep\.at, state\.wave - autoStep\.wave\)\) \{ set\(meta\.tutorial \+ 1\)/);
  assert.match(main, /quiet: tutorialActive\(\)/);
  assert.ok(CONFIG.tutorial.steps.filter((s) => s.auto).length === 1);
});
