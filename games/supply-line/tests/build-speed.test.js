// QA 2026-12-02 (Kohlental W6, Tempo 3×): the speed speeds up the waves, not the build time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simSpeed } from '../src/engine/loop.js';
import { CONFIG } from '../src/config.js';

const MAX = CONFIG.sim.buildSpeedMax;

test('build phase runs at most at 1×, the wave at the chosen speed', () => {
  assert.equal(MAX, 1);
  assert.equal(simSpeed(3, 'build', MAX), 1);
  assert.equal(simSpeed(2, 'build', MAX), 1);
  assert.equal(simSpeed(3, 'wave', MAX), 3);
  assert.equal(simSpeed(2, 'wave', MAX), 2);
});

test('pause and 1× stay as they are in every phase', () => {
  for (const phase of ['build', 'wave', 'won', 'lost']) {
    assert.equal(simSpeed(0, phase, MAX), 0);
    assert.equal(simSpeed(1, phase, MAX), 1);
  }
});

test('30 s countdown at 3× takes 30 s of real time', () => {
  const dt = 1 / CONFIG.sim.tickRate;
  let countdown = 30;
  let real = 0;
  while (countdown > 0) { real += dt; countdown -= dt * simSpeed(3, 'build', MAX); }
  assert.ok(Math.abs(real - 30) < 0.1);
});
