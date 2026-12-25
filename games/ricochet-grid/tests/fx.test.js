// Effects outside the sim: counters, trails, the end scene, the sentences of the first run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFx, CORE_TRAIL, TRAIL } from '../src/fx.js';
import { createState } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';

test('light makes the counter jump; the trails hold the units and the core; reset clears everything', () => {
  const fx = createFx(), s = createState(1);
  fx.on('collect', 10, 10, 0, 3); assert.equal(fx.gained, 3); assert.equal(fx.took, 0);
  s.rt.me.x = 77; fx.tick(s);
  assert.equal(fx.trail[CORE_TRAIL * TRAIL * 2], 77);
  fx.on('lost', 0, 0, 0, 0); fx.reset();
  assert.equal(fx.gained, 0); assert.equal(fx.trailCount, 0); assert.ok(fx.parts.every(p => p.life <= 0));
});

test('first run: three short sentences', () => {
  assert.equal(Object.keys(CONFIG.guide).length, 3);
  for (const t of Object.values(CONFIG.guide)) assert.ok(t.split(' ').length <= 7, t);
});

test('the end scene is shorter than two seconds', () => {
  assert.ok(CONFIG.finale.won < 2 && CONFIG.finale.lost < 2);
});
