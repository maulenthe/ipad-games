// SL-003: readable logistics – depot load / bottleneck, flow rates, target modes, supply priority.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { findTarget, spawnEnemy } from '../src/sim/combat.js';
import { depotLoadLevel } from '../src/sim/logistics.js';
import { deserialize } from '../src/sim/save-format.js';
import { createFlowSampler } from '../src/flow.js';
import { DT, run } from './helpers.js';

const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });

function threeEnemies() {
  const s = createState(1);
  spawnEnemy(s, 'runner', 1);
  spawnEnemy(s, 'runner', 3);
  spawnEnemy(s, 'runner', 1);
  const [a, b, c] = s.enemies;
  // along the first lane (y = 4.5): a far ahead, b strong in the middle, c behind
  a.pos = 12; a.x = 11.5; a.y = 4.5;
  b.pos = 10; b.x = 9.5; b.y = 4.5;
  c.pos = 8; c.x = 7.5; c.y = 4.5;
  return { s, a, b, c };
}

test('target modes: first, last, strong, near', () => {
  const { s, a, b, c } = threeEnemies();
  assert.equal(findTarget(s, 9.5, 5.5, 3.2, 'first'), a);
  assert.equal(findTarget(s, 9.5, 5.5, 3.2, 'last'), c);
  assert.equal(findTarget(s, 9.5, 5.5, 3.2, 'strong'), b);
  assert.equal(findTarget(s, 7.5, 6, 3.2, 'near'), c);
  assert.equal(findTarget(s, 30, 20, 3.2, 'first'), null);
});

test('setTarget / setPriority actions only work on towers with valid values', () => {
  const s = createState(1);
  build(s, 'crossbow', 9, 5);
  build(s, 'sawmill', 11, 7);
  const [, tower, saw] = s.buildings;
  assert.equal(tower.target, 'first');
  assert.equal(applyAction(s, { type: 'setTarget', id: tower.id, mode: 'strong' }).ok, true);
  assert.equal(tower.target, 'strong');
  assert.equal(applyAction(s, { type: 'setTarget', id: tower.id, mode: 'random' }).ok, false);
  assert.equal(applyAction(s, { type: 'setTarget', id: saw.id, mode: 'last' }).ok, false);
  assert.equal(applyAction(s, { type: 'setPriority', id: tower.id, high: true }).ok, true);
  assert.equal(tower.prio, true);
});

test('high priority tower is supplied before a normal one', () => {
  const s = createState(1);
  s.gold = 1000;
  s.countdown = 1e9;
  build(s, 'crossbow', 9, 5);
  build(s, 'crossbow', 8, 10);
  const [hq, first, second] = s.buildings;
  hq.store.bolts = 6; // scarce: not enough for both
  applyAction(s, { type: 'setPriority', id: second.id, high: true });
  run(s, 5);
  assert.ok(second.input.bolts > first.input.bolts, `${second.input.bolts} vs ${first.input.bolts}`);
  assert.equal(second.input.bolts + first.input.bolts, 6);
});

test('depot load rises with traffic and a saturated depot is flagged as bottleneck', () => {
  const s = createState(1);
  s.gold = 10000;
  s.countdown = 1e9;
  const hq = s.buildings[0];
  assert.equal(depotLoadLevel(hq), 'ok');
  for (const [c, r] of [[9, 5], [8, 10], [7, 6], [10, 10], [6, 9], [10, 5]]) build(s, 'crossbow', c, r);
  hq.store.bolts = 200;
  run(s, DT * CONFIG.logistics.dispatchEveryTicks);
  assert.ok(hq.blocked > 0, 'refused deliveries mark the depot');
  run(s, 3);
  assert.ok(hq.load > CONFIG.logistics.loadWarn, `load ${hq.load}`);
  assert.notEqual(depotLoadLevel(hq), 'ok');
  // Once everyone is full, traffic stops and the depot calms down.
  run(s, 30);
  assert.equal(depotLoadLevel(hq), 'ok');
});

test('flow counters and per-minute rates', () => {
  const s = createState(1);
  s.countdown = 1e9;
  build(s, 'sawmill', 11, 7);
  const saw = s.buildings[1];
  const flow = createFlowSampler();
  for (let i = 0; i < 31 / DT; i++) { step(s, DT); flow.sample(s); }
  assert.equal(saw.made.wood, 10); // 1 wood per 3 s
  const perMin = flow.perMinute(s, saw, 'made', 'wood');
  assert.ok(Math.abs(perMin - 60 / CONFIG.buildings.sawmill.recipe.time) <= 2.5, `rate ${perMin}`);
  assert.equal(createFlowSampler().perMinute(s, saw, 'made', 'wood'), null, 'no data yet');
});

test('migration v2 -> v3 keeps the match and adds the new fields', () => {
  const s = createState(3);
  build(s, 'crossbow', 9, 5);
  build(s, 'depot', 7, 11);
  // fake a v2 save: strip the new fields
  for (const b of s.buildings) {
    delete b.used; delete b.made; delete b.target; delete b.prio; delete b.sent; delete b.load; delete b.blocked;
  }
  delete s.stats.earlyGold;
  s.saveVersion = 2;
  const m = deserialize(JSON.stringify(s));
  assert.equal(m.saveVersion, SAVE_VERSION);
  assert.equal(m.buildings.length, 3);
  const tower = m.buildings.find((b) => b.type === 'crossbow');
  assert.equal(tower.target, 'first');
  assert.equal(tower.prio, false);
  assert.equal(m.buildings.find((b) => b.type === 'depot').load, 0);
  for (let i = 0; i < 40; i++) step(m, DT);
  assert.ok(Number.isFinite(m.buildings[0].load));
});
