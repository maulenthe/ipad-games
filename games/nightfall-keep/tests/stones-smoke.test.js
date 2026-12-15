import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rockShape } from '../src/landscape.js';
import { puffStep } from '../src/drawing.js';
import { THEME } from '../src/theme.js';

test('NK-168: a stone has its corners, a flat foot and the same shape every time', () => {
  const R = THEME.rock;
  for (let seed = 0; seed < 40; seed++) {
    const s = 6 + seed % 9;
    const pts = rockShape(100, 50, s, seed);
    assert.equal(pts.length, 2 * R.corners);
    assert.deepEqual(rockShape(100, 50, s, seed), pts);
    for (let i = 0; i < pts.length; i += 2) {
      assert.ok(Math.hypot(pts[i] - 100, pts[i + 1] - 50) <= s * R.round[1] + 1e-9, 'corner inside the stone size');
      assert.ok(pts[i + 1] <= 50 + s * R.foot + 1e-9, 'no corner below the flat foot');
    }
  }
  // Different stones look different.
  assert.notDeepEqual(rockShape(0, 0, 10, 1), rockShape(0, 0, 10, 2));
});

test('NK-168: smoke colours come in a few night steps (one puff picture per step)', () => {
  const seen = new Set();
  for (let t = -0.2; t <= 1.2; t += 0.001) seen.add(puffStep(t));
  assert.equal(seen.size, THEME.puff.steps + 1);
  assert.equal(puffStep(0), 0);
  assert.equal(puffStep(1), 1);
  assert.equal(puffStep(5), 1);
});
