import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { challengeOf, challengeValue, wouldBreak, buildLimit } from '../src/sim/challenge.js';

test('cableway shares the four-depot star limit only on Mountain Pass', () => {
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  s.buildings.push(makeBuilding(s, 'depot', 1, 1), makeBuilding(s, 'depot', 2, 1),
    makeBuilding(s, 'depot', 3, 1), makeBuilding(s, 'cableway', 4, 1));
  assert.equal(challengeValue(s, challengeOf(s)), 4);
  assert.equal(wouldBreak(s, { type: 'build', building: 'cableway' }), true);
  assert.equal(wouldBreak(s, { type: 'build', building: 'depot' }), true);
  assert.equal(buildLimit(s, 'cableway').full, true);
  const other = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(buildLimit(other, 'cableway'), null);
});

test('a slope crossing costs 40% throughput; the cableway bypasses it', async () => {
  const { slopeRouteCosts } = await import('../src/sim/slope.js');
  const slope = [[4, 0, 2, 10]];
  const src = { x: 1, y: 5, type: 'sawmill' };
  const a = { x: 3, y: 5, type: 'depot' };
  const b = { x: 7, y: 5, type: 'depot' };
  const dst = { x: 8, y: 5, type: 'crossbow' };
  const ordinary = slopeRouteCosts(src, [a, b], dst, slope, 0.6);
  assert.ok(ordinary.every((v) => Math.abs(v - 1 / 0.6) < 1e-9));
  const cable = slopeRouteCosts(src, [a, { ...b, type: 'cableway' }], dst, slope, 0.6);
  assert.deepEqual(cable, [1, 1]);
  assert.deepEqual(slopeRouteCosts(src, [a, b], dst, [], 0.6), [1, 1]);
});

test('loading a v26 match counts an existing cableway without discarding it', async () => {
  const { migrate } = await import('../src/sim/migrate.js');
  const { SAVE_VERSION } = await import('../src/sim/state.js');
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  s.buildings.push(makeBuilding(s, 'depot', 1, 1), makeBuilding(s, 'depot', 2, 1),
    makeBuilding(s, 'depot', 3, 1), makeBuilding(s, 'depot', 4, 1), makeBuilding(s, 'cableway', 5, 1));
  s.saveVersion = 26;
  assert.equal(s.challenge.broken, false);
  const restored = migrate(s);
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.equal(restored.challenge.broken, true);
  assert.equal(restored.buildings.filter((b) => b.type === 'cableway').length, 1);
});

test('a real delivery consumes additional tokens at both ends of a steep link', async () => {
  const { send } = await import('../src/sim/logistics.js');
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  const a = makeBuilding(s, 'depot', 12, 6);
  const b = makeBuilding(s, 'depot', 15, 6);
  const target = makeBuilding(s, 'crossbow', 17, 6);
  s.buildings.push(a, b, target); s.netRev++;
  assert.equal(send(s, hq, target, 'bolts'), 1);
  const spentA = 4 - a.tokens;
  const spentB = 4 - b.tokens;
  assert.ok(Math.abs(spentA - 1 / 0.6) < 1e-9, `first depot: ${spentA}`);
  assert.ok(Math.abs(spentB - 1 / 0.6) < 1e-9, `second depot: ${spentB}`);
});

test('the mountain band leaves a real unpenalized detour around its northern edge', async () => {
  const { slopeRouteCosts } = await import('../src/sim/slope.js');
  const { getMap } = await import('../src/sim/map.js');
  const slopes = getMap('bergpass').slopes;
  const at = (x, y) => ({ x, y, type: 'depot' });
  assert.deepEqual(slopeRouteCosts(at(11, 1), [at(12, 1), at(15, 1), at(18, 1)], at(19, 1), slopes, 0.6), [1, 1, 1]);
  assert.ok(slopeRouteCosts(at(11, 8), [at(12, 8), at(16, 8)], at(18, 8), slopes, 0.6).every((v) => v > 1));
});

test('a saturated steep link does not debit goods or depot tokens', async () => {
  const { send } = await import('../src/sim/logistics.js');
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  const a = makeBuilding(s, 'depot', 12, 6);
  const b = makeBuilding(s, 'depot', 15, 6);
  const target = makeBuilding(s, 'crossbow', 17, 6);
  s.buildings.push(a, b, target); s.netRev++;
  a.tokens = 1.2;
  const stock = hq.store.bolts;
  assert.equal(send(s, hq, target, 'bolts'), false);
  assert.equal(hq.store.bolts, stock);
  assert.equal(a.tokens, 1.2);
  assert.equal(b.tokens, 4);
  assert.equal(target.incoming.bolts, 0);
});
