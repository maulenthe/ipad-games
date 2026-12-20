// Effects outside the game state (src/fx.js) and the guided first run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createFx, NUM_TIME } from '../src/fx.js';

test('collected light of one unit within a moment flies to the counter as one number; the counter jumps when it arrives', () => {
  const fx = createFx();
  fx.on('collect', 100, 100, 2, 1);
  fx.on('collect', 120, 100, 2, 3);
  fx.on('collect', 500, 300, 4, 2);
  fx.update(0.1);
  assert.ok(fx.nums.every(n => n.t >= NUM_TIME), 'not yet: more light may follow');
  fx.update(0.2);
  const flying = fx.nums.filter(n => n.t < NUM_TIME);
  assert.deepEqual(flying.map(n => n.val).sort(), [2, 4]);
  assert.equal(fx.gained, 0);
  fx.update(NUM_TIME);
  assert.equal(fx.gained, 6);
  // The light the core pulls in at the end of a wave is one number from the core.
  fx.on('sweep', 10, 10, 0, 5); fx.on('sweep', 900, 700, 0, 2);
  fx.update(0.3);
  const n = fx.nums.find(o => o.t < NUM_TIME);
  assert.equal(n.val, 7);
  assert.equal(n.x, CONFIG.field.w / 2);
});

test('never more numbers than the pool holds: an old number arrives at once', () => {
  const fx = createFx();
  let sum = 0;
  for (let i = 0; i < 40; i++) { fx.on('collect', 50, 50, i % CONFIG.slots, 1); sum++; fx.update(0.26); }
  fx.update(NUM_TIME + 0.3);
  assert.equal(fx.gained, sum, 'no light is lost on the way to the counter');
});

test('a bought part pulls two signs into one; reset clears everything', () => {
  const fx = createFx();
  fx.merge(3, true);
  assert.equal(fx.mergeSlot, 3); assert.equal(fx.mergeT, 0); assert.equal(fx.mergeUp, true);
  fx.on('collect', 1, 1, 0, 9);
  fx.reset();
  fx.update(1);
  assert.equal(fx.gained, 0);
  assert.ok(fx.mergeT > 1);
});

test('guided first run: one short sentence per step – aim, start, flick, core pulse, shop, modules, tree', () => {
  for (const key of ['aim', 'go', 'flick', 'pulse', 'shop', 'mods', 'tree']) {
    const text = CONFIG.guide[key];
    assert.ok(text && text.length <= 45 && text.split(' ').length <= 7, key);
  }
  assert.match(CONFIG.guide.aim, /Zieh/); assert.match(CONFIG.guide.flick, /Schnippen/); assert.match(CONFIG.guide.pulse, /Kern/);
});

test('a bounce at a mirror wall or at the inner ring makes one wave at that wall, with sparks that fly', () => {
  for (const [side, wall] of [[4, 2], [5, 0]]) {
    const fx = createFx();
    fx.on('bounce', 500, 300, side, 0); // the frame wave stays away: this is not the frame
    assert.ok(fx.ripples.every(r => r.t > 1) && fx.parts.every(p => !(p.life > 0)), 'no wave at the frame, no sparks yet');
    fx.on('wall', 500, 300, side, wall);
    const live = fx.ripples.filter(r => r.t === 0);
    assert.equal(live.length, 1);
    assert.deepEqual([live[0].x, live[0].y, live[0].side, live[0].wall], [500, 300, side, wall]);
    const sparks = fx.parts.filter(p => p.life > 0);
    assert.ok(sparks.length >= 1 && sparks.every(p => Number.isFinite(p.vx) && Number.isFinite(p.vy)), 'sparks have a direction');
  }
});
