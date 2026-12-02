// QA 2026-12-02 (Kupferschlucht, Welle 3): the defeat reason names a step that works at once.
// Red stretch outside the network → "Baue zuerst ein Depot zur roten Strecke"; the gold line keeps one depot back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { breachReport, gapOffNet } from '../src/sim/breach.js';
import { idleGold } from '../src/sim/stats.js';

// far = the HQ (and with it the whole network) moves into the map corner, away from the path.
const lostWith = (mapId, far = false) => {
  const s = createState(1, mapId, 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  if (far) { hq.col = 0; hq.row = 0; }
  s.buildings.push(makeBuilding(s, 'crossbow', hq.col + 2, hq.row));
  s.netRev = (s.netRev ?? 0) + 1;
  s.gold = 347;
  s.lives = 0;
  return s;
};

test('Kupferschlucht: red stretch outside the network → depot first', () => {
  const r = breachReport(lostWith('kupferschlucht', true));
  assert.equal(r.reason, 'range');
  assert.equal(r.offNet, true);
  assert.match(r.text, /außerhalb des Netzes/);
  assert.match(r.text, /Baue zuerst ein Depot zur roten Strecke, dann Türme dort\.$/);
  assert.doesNotMatch(r.text, /Baue dort Türme/);
});

test('the red stretch reaches the network → towers there', async () => {
  const { gapNetShare } = await import('../src/sim/breach.js');
  // Kupferschlucht at the start: the HQ reaches only a short part of the path → "größtenteils", depot first
  assert.match(breachReport(lostWith('kupferschlucht')).text, /sie liegt größtenteils außerhalb des Netzes\. .*Baue zuerst ein Depot/);
  const s = lostWith('kohlental');
  const hq = s.buildings.find((b) => b.type === 'hq');
  assert.equal(gapNetShare(s, { pts: [[hq.col + 4, hq.row + 1], [hq.col - 2, hq.row + 1]] }), 1, 'next to the HQ every point is in reach');
  assert.equal(gapNetShare(s, { pts: [[39, 25]] }), 0, 'the far corner is not');
  assert.equal(gapOffNet(s, null), false, 'no gap, no depot advice');
  const share = CONFIG.breach.netShare;
  try {
    CONFIG.breach.netShare = 0; // every stretch counts as reachable
    const r = breachReport(s);
    assert.equal(r.offNet, false);
    assert.match(r.text, /Baue dort Türme\.$/);
  } finally {
    CONFIG.breach.netShare = share;
  }
});

test('idle gold keeps one depot back when the stretch is outside the network', () => {
  const bow = CONFIG.buildings.crossbow.cost;
  const depot = CONFIG.buildings.depot.cost;
  const gold = 3 * bow + depot - 1;
  assert.deepEqual(idleGold(gold, 0, 20), { gold, towers: 3, limited: false });
  assert.deepEqual(idleGold(gold, 0, 20, Infinity, true), { gold, towers: 2, limited: false, depot: true });
  assert.deepEqual(idleGold(347, 0, 20, 3, true), { gold: 347, towers: 3, limited: true, depot: true });
});

test('build phase: the coverage advice asks for a depot first when no red stretch lies in the network', async () => {
  const { coverageHint } = await import('../src/sim/breach.js');
  const s = lostWith('kupferschlucht', true);
  s.phase = 'build';
  s.lives = 20;
  const h = coverageHint(s);
  assert.equal(h.level, 'low');
  assert.equal(h.advice, 'depot');
  for (const id of ['kohlental', 'kupferschlucht']) {
    assert.equal(coverageHint(Object.assign(lostWith(id), { phase: 'build', lives: 20 })).advice, 'crossbow', `${id}: a crossbow fits at the red stretch`);
  }
});

test('Rostfluss at the depot limit: tear one down and build it towards the red stretch', async () => {
  const { depotStep } = await import('../src/sim/breach.js');
  const { buildLimit } = await import('../src/sim/challenge.js');
  const { getMap } = await import('../src/sim/map.js');
  const s = createState(1, 'rostfluss', 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  // the path point farthest from the HQ: no tile in crossbow range lies in the network
  const far = getMap('rostfluss').routes[0].pts.reduce((a, p) => (Math.hypot(p[0] - hq.col, p[1] - hq.row) > Math.hypot(a[0] - hq.col, a[1] - hq.row) ? p : a));
  const gap = { route: 0, len: 4, end: 0, pts: [far] };
  assert.equal(depotStep(s, [gap]), 'depot');
  for (const [dc, dr] of [[-2, 0], [0, -2], [0, 2], [-2, 2]]) s.buildings.push(makeBuilding(s, 'depot', hq.col + dc, hq.row + dr));
  s.netRev = (s.netRev ?? 0) + 1;
  assert.ok(buildLimit(s, 'depot')?.full, 'the depot limit is reached');
  assert.equal(depotStep(s, [gap]), 'depotMove');
  assert.equal(depotStep(s, []), null, 'no red stretch, no depot advice');
});
