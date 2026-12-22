import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, makeUnit, placeAtHome } from '../src/sim/state.js';
import { applyAction, openShop } from '../src/sim/actions.js';
import { step, beginWave, hurt } from '../src/sim/step.js';
import { setEmitter } from '../src/sim/events.js';
import { rerollCost, sellValue } from '../src/sim/shop.js';
import { recalc } from '../src/sim/mods.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { previewPath, path } from '../src/render.js';
import { random } from '../src/engine/rng.js';

const { w: W, h: H } = CONFIG.field;

/** A state in a wave with no planned enemies and exactly the given units. */
function arena(types) {
  const s = createState(5);
  s.units = types.map(t => makeUnit(s, t));
  recalc(s);
  beginWave(s);
  s.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }]; // keeps the wave open
  return s;
}
function addEnemy(s, type, x, y) {
  const e = s.rt.enemies[s.rt.top++];
  const def = CONFIG.enemies[type];
  Object.assign(e, { alive: true, type, x, y, px: x, py: y, hp: def.hp, maxHp: def.hp, speed: def.speed, r: def.r, edge: 3, flash: 0 });
  const d = Math.hypot(W / 2 - x, H / 2 - y) || 1;
  e.dx = (W / 2 - x) / d; e.dy = (H / 2 - y) / d;
  e.hitAt.fill(-9999);
  s.rt.alive++;
  return e;
}

test('a bouncer stays inside the frame and keeps its speed', () => {
  const s = arena(['runner']);
  const u = s.units[0], r = CONFIG.units.runner.r;
  let bounces = 0;
  setEmitter((kind) => { if (kind === 'bounce') bounces++; });
  for (let i = 0; i < 2000; i++) {
    step(s);
    assert.ok(u.x >= r - 1e-6 && u.x <= W - r + 1e-6 && u.y >= r - 1e-6 && u.y <= H - r + 1e-6);
  }
  setEmitter(null);
  assert.ok(bounces > 10);
  assert.ok(Math.abs(Math.hypot(u.vx, u.vy) - CONFIG.units.runner.speed) < 1e-6);
});

test('the path preview shows the real first bounce', () => {
  const s = arena(['runner']);
  const u = s.units[0];
  const first = { x: 0, y: 0 };
  let seen = false;
  setEmitter((kind) => { if (kind === 'bounce' && !seen) { seen = true; first.x = u.x; first.y = u.y; } });
  placeAtHome(u);
  const copy = { ...u };
  for (let i = 0; i < 600 && !seen; i++) step(s);
  setEmitter(null);
  assert.ok(previewPath(copy, s) >= 4 && seen);
  // Point 1 of the preview is the touch point on the frame; the unit (radius r) is there within one tick of travel.
  const reach = CONFIG.units.runner.speed / CONFIG.tickRate + 1 + CONFIG.units.runner.r;
  assert.ok(Math.hypot(path[2] - first.x, path[3] - first.y) <= reach, `preview ${path[2]}/${path[3]} vs ${first.x}/${first.y}`);
});

test('an orbiter keeps its distance to the core', () => {
  const s = arena(['orbiter']);
  for (let i = 0; i < 500; i++) step(s);
  const u = s.units[0];
  assert.ok(Math.abs(Math.hypot(u.x - W / 2, u.y - H / 2) - CONFIG.units.orbiter.orbit) < 1e-6);
});

test('a ram hits the same enemy only once per pass', () => {
  const s = arena(['orbiter']);
  const u = s.units[0];
  const e = addEnemy(s, 'brute', u.x, u.y);
  e.speed = 0;
  step(s); step(s); step(s);
  assert.equal(e.hp, CONFIG.enemies.brute.hp - CONFIG.units.orbiter.ram);
});

test('the gunner shoots the nearest enemy in range and nothing outside', () => {
  const s = arena(['gunner']);
  const u = s.units[0];
  const far = addEnemy(s, 'runner', u.x < W / 2 ? W - 20 : 20, u.y);
  far.speed = 0;
  for (let i = 0; i < 120; i++) step(s);
  assert.equal(far.hp, CONFIG.enemies.runner.hp, 'out of range');
  const near = addEnemy(s, 'runner', s.units[0].x + 60, s.units[0].y);
  near.speed = 0;
  for (let i = 0; i < 120 && near.alive; i++) step(s);
  assert.equal(near.alive, false);
});

test('an enemy at the core costs integrity and is counted by its side', () => {
  const s = arena([]);
  s.wave = 7; // a wave whose enemies hit the core in full (the first three hurt it less)
  addEnemy(s, 'runner', W / 2 - CONFIG.core.r - 12, H / 2);
  for (let i = 0; i < 60; i++) step(s);
  assert.equal(s.core.hp, CONFIG.core.hp - CONFIG.enemies.runner.hit);
  assert.equal(s.stats.hitsFrom[3], CONFIG.enemies.runner.hit);
});

test('light: units collect on their path, the core sweeps the rest at half value, saved light pays interest', () => {
  const s = arena(['orbiter']);
  s.light = 20;
  // One shard on the ring (collected), three far away (swept at half).
  const u = s.units[0];
  const far = addEnemy(s, 'brute', 60, 60), close = addEnemy(s, 'brute', u.x, u.y);
  hurt(s, far, 999, 0);
  hurt(s, close, 999, 0);
  s.rt.spawns = [];
  for (let i = 0; i < 10 && s.phase === 'wave'; i++) step(s);
  assert.equal(s.phase, 'shop');
  const light = CONFIG.enemies.brute.light;
  assert.equal(s.last.collected, light);
  assert.equal(s.last.swept, Math.floor(light * CONFIG.economy.sweepShare));
  assert.equal(s.last.interest, Math.min(CONFIG.economy.interestCap, Math.floor((20 + light + s.last.swept) / CONFIG.economy.interestPer)));
  assert.equal(s.light, 20 + light + s.last.swept + s.last.interest);
});

// v0.15: after a reroll the workshop showed the same card four times. Random offers are now all different – for every
// core (Pendel favours the Pendler four times over) and with boosts in the mix.
test('shop: the four offers of a roll are all different, after every reroll', () => {
  for (const core of Object.keys(CONFIG.cores)) {
    for (let seed = 1; seed <= 20; seed++) {
      const s = createState(seed, { core });
      s.wave = 6; s.light = 1e6;
      for (let n = 0; n < 12; n++) {
        assert.ok(applyAction(s, { type: 'reroll' }));
        const types = s.shop.offers.map(o => o.type);
        assert.equal(new Set(types).size, types.length, `${core} seed ${seed}: ${types}`);
      }
    }
  }
});

test('shop: buy fills a slot, costs light and stops at six; sell pays half, the last unit stays; reroll gets dearer', () => {
  const s = createState(3);
  s.light = 1000;
  assert.deepEqual(s.shop.offers.map(o => o.type), CONFIG.start.offers, 'guided first offers');
  const price = s.shop.offers[0].price;
  assert.ok(applyAction(s, { type: 'buy', i: 0 }));
  assert.equal(s.light, 1000 - price);
  assert.equal(s.units.length, 2);
  assert.equal(applyAction(s, { type: 'buy', i: 0 }), false, 'sold');
  const c0 = rerollCost(s);
  assert.ok(applyAction(s, { type: 'reroll' }));
  assert.equal(rerollCost(s), c0 + CONFIG.shop.rerollStep);
  for (const type of ['gunner', 'shuttle', 'tracer', 'pulsar']) {
    s.shop.offers[0] = { kind: 'unit', type, price: 1, sold: false };
    assert.ok(applyAction(s, { type: 'buy', i: 0 }));
  }
  assert.equal(s.units.length, CONFIG.slots);
  s.shop.offers[0] = { kind: 'unit', type: 'weaver', price: 1, sold: false };
  assert.equal(applyAction(s, { type: 'buy', i: 0 }), false, 'no free slot');
  const unit = s.units[1], before = s.light;
  assert.ok(applyAction(s, { type: 'sell', id: unit.id }));
  assert.equal(s.light, before + sellValue(unit));
  assert.equal(sellValue(unit), Math.floor(unit.paid * CONFIG.economy.sellShare));
  assert.equal(s.units.length, CONFIG.slots - 1);
  s.light = 0;
  assert.equal(applyAction(s, { type: 'reroll' }), false);
  openShop(s);
  assert.equal(rerollCost(s), CONFIG.shop.rerollBase);
  s.units = [s.units[0]];
  assert.equal(applyAction(s, { type: 'sell', id: s.units[0].id }), false, 'the last unit stays');
});

test('same seed and same actions give the same run', () => {
  const run = () => {
    const s = createState(77);
    applyAction(s, { type: 'buy', i: 0 });
    for (let w = 0; w < 3 && s.phase === 'shop'; w++) {
      applyAction(s, { type: 'startWave' });
      while (s.phase === 'wave') step(s);
      if (s.phase === 'shop') applyAction(s, { type: 'buy', i: 1 });
    }
    return serialize(s);
  };
  assert.equal(run(), run());
});

test('a save comes back as the same workshop and plays on', () => {
  const s = createState(9);
  applyAction(s, { type: 'buy', i: 0 });
  const back = deserialize(serialize(s));
  assert.equal(serialize(back), serialize(s));
  assert.ok(applyAction(back, { type: 'startWave' }));
  for (let i = 0; i < 300; i++) step(back);
  assert.throws(() => deserialize('{"foo":1}'));
});

test('fuzz: 2000 random actions never break the state', () => {
  const s0 = { rng: 12345 };
  let s = createState(4);
  const kinds = ['buy', 'buy', 'sell', 'reroll', 'tree', 'place', 'startWave', 'grab', 'flick', 'nonsense'];
  const nodes = Object.values(CONFIG.tree).flatMap(b => b.nodes.map(x => x.id));
  for (let n = 0; n < 2000; n++) {
    const type = kinds[Math.floor(random(s0) * kinds.length)];
    const ids = s.units.map(u => u.id);
    const id = type === 'tree' ? nodes[Math.floor(random(s0) * nodes.length)] : ids[Math.floor(random(s0) * (ids.length + 1))];
    applyAction(s, { type, i: Math.floor(random(s0) * 6) - 1, id, x: random(s0) * 1400 - 100, y: random(s0) * 1000 - 80 });
    for (let i = 0; i < 40; i++) step(s);
    if (s.phase === 'shop' && random(s0) < 0.2) openShop(s);
    assert.ok(s.light >= 0 && Number.isFinite(s.light));
    assert.ok(s.core.hp <= s.core.maxHp && Number.isFinite(s.core.hp) && s.core.maxHp >= 10);
    assert.ok(s.units.length <= CONFIG.slots);
    for (const u of s.units) assert.ok(Number.isFinite(u.x + u.y));
    JSON.parse(serialize(s));
    if (s.phase === 'lost' || s.phase === 'won') s = createState(n);
  }
});
