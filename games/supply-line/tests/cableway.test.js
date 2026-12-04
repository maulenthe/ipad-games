import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { makeBuilding, isAvailable, checkPlacement } from '../src/sim/buildings.js';
import { getNetwork, netRadius } from '../src/sim/network.js';
import { send, stepCarriers } from '../src/sim/logistics.js';
import { migrate } from '../src/sim/migrate.js';
import { advanceOnSlopes } from '../src/sim/slope.js';
import { playBot, LAB_K } from './helpers.js';

test('cableway is offered only on Bergpass with seven-tile reach and low throughput', () => {
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  const other = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(isAvailable(s, 'cableway'), true);
  assert.equal(isAvailable(other, 'cableway'), false);
  assert.equal(checkPlacement(other, 'cableway', 9, 9).ok, false);
  const cable = makeBuilding(s, 'cableway', 11, 9);
  assert.equal(netRadius(s, cable), 7);
  assert.equal(CONFIG.buildings.cableway.depot.throughput, 2);
  const money = s.gold;
  assert.ok(applyAction(s, { type: 'build', building: 'cableway', col: 10, row: 9 }).ok);
  assert.equal(s.gold, money - CONFIG.buildings.cableway.cost);
  assert.ok(CONFIG.buildings.cableway.cost > CONFIG.buildings.depot.cost);
  const seven = makeBuilding(s, 'depot', 18, 9);
  const eight = makeBuilding(s, 'depot', 19, 9);
  s.buildings.push(cable, seven, eight); s.netRev++;
  const net = getNetwork(s);
  assert.ok(net.route(cable.id, seven.id));
  // Remove the intermediate depot so it cannot relay the last tile.
  s.buildings = s.buildings.filter((b) => b.id !== seven.id); s.netRev++;
  assert.equal(getNetwork(s).route(cable.id, eight.id), null);
});

test('a cable segment bypasses the slope; walking still takes longer', () => {
  const points = [9.5, 8, 14.5, 8], slope = [[10, 6, 3, 5]];
  assert.equal(advanceOnSlopes(points, 0, 1, slope, 0.6, [0]), 1);
  assert.ok(advanceOnSlopes(points, 0, 1, slope, 0.6) < 1);
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  s.carriers = [{ pts: points, d: 0, len: 5, to: -1, good: 'wood', cableSegments: [0] }];
  stepCarriers(s, 1 / 6);
  assert.equal(s.carriers[0].d, 1);
});

test('old saves retain moving carriers with no cable segments', () => {
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  s.saveVersion = 24;
  s.carriers = [{ pts: [12.5, 8, 17.5, 8], d: 0, len: 5, to: -1, good: 'wood' }];
  const restored = migrate(s);
  assert.equal(restored.saveVersion, SAVE_VERSION);
  assert.deepEqual(restored.carriers[0].cableSegments, []);
  stepCarriers(restored, 1 / 6);
  assert.ok(restored.carriers[0].d < 1);
});

test('delivery uses the cableway and its token limits throughput', () => {
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  const cable = makeBuilding(s, 'cableway', 11, 9);
  const target = makeBuilding(s, 'crossbow', 17, 9);
  s.buildings.push(cable, target); s.netRev++;
  assert.equal(send(s, hq, target, 'bolts'), 1);
  assert.ok(s.carriers[0].cableSegments.length > 0);
  assert.equal(send(s, hq, target, 'bolts'), 1);
  assert.equal(send(s, hq, target, 'bolts'), false);
  assert.equal(target.incoming.bolts, 2);
});

test('a strategy that invests in the cableway can still win on both difficulties', (t) => {
  const plan = [...LAB_K.slice(0, 40), ['cableway', 11, 13], ...LAB_K.slice(40)];
  for (const difficulty of ['normal', 'easy']) {
    const s = playBot(plan, { mapId: 'bergpass', rules: 'campaign', difficulty, spend: true });
    assert.equal(s.phase, 'won', `${difficulty}: wave ${s.wave}`);
    assert.ok(s.time >= 1200 && s.time <= 1800);
    t.diagnostic(`${difficulty}: ${Math.round(s.time)} s, ${s.lives} lives`);
  }
});
