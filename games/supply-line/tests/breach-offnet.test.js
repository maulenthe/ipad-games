// QA 2026-12-02 (Kupferschlucht, Welle 3): the defeat reason names a step that works at once.
// Red stretch outside the network → "Baue zuerst ein Depot zur roten Strecke"; the gold line keeps one depot back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { breachReport, gapOffNet } from '../src/sim/breach.js';
import { idleGold } from '../src/sim/stats.js';

const lostWith = (mapId) => {
  const s = createState(1, mapId, 'normal', 'campaign');
  const hq = s.buildings.find((b) => b.type === 'hq');
  s.buildings.push(makeBuilding(s, 'crossbow', hq.col + 2, hq.row));
  s.netRev = (s.netRev ?? 0) + 1;
  s.gold = 347;
  s.lives = 0;
  return s;
};

test('Kupferschlucht: red stretch outside the network → depot first', () => {
  const r = breachReport(lostWith('kupferschlucht'));
  assert.equal(r.reason, 'range');
  assert.equal(r.offNet, true);
  assert.match(r.text, /außerhalb des Netzes/);
  assert.match(r.text, /Baue zuerst ein Depot zur roten Strecke, dann Türme dort\.$/);
  assert.doesNotMatch(r.text, /Baue dort Türme/);
});

test('Kohlental: the red stretch reaches the network → towers there', () => {
  const s = lostWith('kohlental');
  const r = breachReport(s);
  assert.equal(r.reason, 'range');
  assert.equal(r.offNet, false);
  assert.match(r.text, /Baue dort Türme\.$/);
  assert.equal(gapOffNet(s, null), false, 'no gap, no depot advice');
});

test('idle gold keeps one depot back when the stretch is outside the network', () => {
  const bow = CONFIG.buildings.crossbow.cost;
  const depot = CONFIG.buildings.depot.cost;
  const gold = 3 * bow + depot - 1;
  assert.deepEqual(idleGold(gold, 0, 20), { gold, towers: 3, limited: false });
  assert.deepEqual(idleGold(gold, 0, 20, Infinity, true), { gold, towers: 2, limited: false, depot: true });
  assert.deepEqual(idleGold(347, 0, 20, 3, true), { gold: 347, towers: 3, limited: true, depot: true });
});
