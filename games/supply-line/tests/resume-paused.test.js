// QA 2026-12-03 (Eisenkessel W8): "Weiterspielen" during a wave waits in pause, the build phase runs at 1×.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resumeSpeed } from '../src/engine/loop.js';
import { CONFIG } from '../src/config.js';

const PAUSED = CONFIG.sim.resumePausedPhases;

test('continuing during a wave starts paused', () => {
  assert.equal(resumeSpeed('wave', PAUSED), 0);
});

test('continuing in the build phase or after the end runs at 1×', () => {
  for (const phase of ['build', 'won', 'lost']) assert.equal(resumeSpeed(phase, PAUSED), 1);
});

test('the pause note names the button that resumes (UX-Pass U2: ▶ on the pause button)', () => {
  assert.match(CONFIG.sim.pausedNote, /▶/);
  assert.ok(CONFIG.sim.speeds.includes(0));
});
