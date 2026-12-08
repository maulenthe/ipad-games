import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { challengeOf, challengeValue, wouldBreak, buildLimit } from '../src/sim/challenge.js';

test('Mountain Pass: the depot star counts depots only', () => {
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  s.buildings.push(makeBuilding(s, 'depot', 1, 1), makeBuilding(s, 'depot', 2, 1), makeBuilding(s, 'depot', 3, 1), makeBuilding(s, 'depot', 4, 1));
  assert.equal(challengeValue(s, challengeOf(s)), 4);
  assert.equal(wouldBreak(s, { type: 'build', building: 'depot' }), true);
  assert.equal(buildLimit(s, 'depot').full, true);
  assert.equal(CONFIG.buildings.cableway, undefined, 'the Seilbahn is gone (Gesellschafter 07.12.)');
});

test('a slope crossing costs 40% throughput', async () => {
  const { slopeRouteCosts } = await import('../src/sim/slope.js');
  const slope = [[4, 0, 2, 10]];
  const src = { x: 1, y: 5, type: 'sawmill' };
  const a = { x: 3, y: 5, type: 'depot' };
  const b = { x: 7, y: 5, type: 'depot' };
  const dst = { x: 8, y: 5, type: 'crossbow' };
  const ordinary = slopeRouteCosts(src, [a, b], dst, slope, 0.6);
  assert.ok(ordinary.every((v) => Math.abs(v - 1 / 0.6) < 1e-9));
  assert.deepEqual(slopeRouteCosts(src, [a, b], dst, [], 0.6), [1, 1]);
});

test('loading a v35 match tears a cableway down with 70 % back and drops a Seilbahn kit', async () => {
  const { migrate } = await import('../src/sim/migrate.js');
  const { SAVE_VERSION } = await import('../src/sim/state.js');
  const s = createState(1, 'nordlager', 'normal', 'campaign'); // not Bergpass or Gletscher: their own face starts a match again
  const cable = { ...makeBuilding(s, 'depot', 5, 1), type: 'cableway', invested: 140 };
  s.buildings.push(makeBuilding(s, 'depot', 1, 1), cable);
  s.ways = { [`1-${cable.id}`]: 2 };
  s.kits = { cableway: 1, depot: 1 };
  s.carriers.push({ id: 99, good: 'bolts', to: 1, pts: [0, 0, 1, 0], len: 1, d: 0, cableSegments: [0] });
  s.saveVersion = 35;
  const gold = s.gold;
  const restored = migrate(JSON.parse(JSON.stringify(s)));
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.equal(restored.buildings.some((b) => b.type === 'cableway'), false);
  assert.equal(restored.gold, gold + 98);
  assert.deepEqual(restored.ways, {});
  assert.deepEqual(restored.kits, { depot: 1 });
  assert.equal(restored.carriers[0].cableSegments, undefined);
});

test('a real delivery consumes additional tokens at both ends of a steep link', async () => {
  const { send } = await import('../src/sim/logistics.js');
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  const a = makeBuilding(s, 'depot', 15, 12); // on the slope (columns 15–18)
  const b = makeBuilding(s, 'depot', 17, 10);
  const target = makeBuilding(s, 'crossbow', 19, 8);
  s.buildings.push(a, b, target); s.netRev++;
  assert.equal(send(s, hq, target, 'bolts'), 1);
  const spentA = 4 - a.tokens;
  const spentB = 4 - b.tokens;
  assert.ok(Math.abs(spentA - 1 / 0.6) < 1e-9, `first depot: ${spentA}`);
  assert.ok(Math.abs(spentB - 1 / 0.6) < 1e-9, `second depot: ${spentB}`);
});

test('the slope leaves a real unpenalized detour round its southern foot', async () => {
  const { slopeRouteCosts } = await import('../src/sim/slope.js');
  const { getMap } = await import('../src/sim/map.js');
  const slopes = getMap('bergpass').slopes;
  const at = (x, y) => ({ x, y, type: 'depot' });
  assert.deepEqual(slopeRouteCosts(at(11, 16), [at(12, 16), at(15, 16), at(18, 16)], at(19, 16), slopes, 0.6), [1, 1, 1]);
  assert.ok(slopeRouteCosts(at(13, 8), [at(14, 8), at(17, 8)], at(19, 8), slopes, 0.6).every((v) => v > 1));
});

test('a saturated steep link does not debit goods or depot tokens', async () => {
  const { send } = await import('../src/sim/logistics.js');
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  const a = makeBuilding(s, 'depot', 15, 12); // on the slope (columns 15–18)
  const b = makeBuilding(s, 'depot', 17, 10);
  const target = makeBuilding(s, 'crossbow', 19, 8);
  s.buildings.push(a, b, target); s.netRev++;
  a.tokens = 1.2;
  const stock = hq.store.bolts;
  assert.equal(send(s, hq, target, 'bolts'), false);
  assert.equal(hq.store.bolts, stock);
  assert.equal(a.tokens, 1.2);
  assert.equal(b.tokens, 4);
  assert.equal(target.incoming.bolts, 0);
});
