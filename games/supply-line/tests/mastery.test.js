import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { canMaster, masteryTier, masterStats } from '../src/sim/mastery.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { towerStats } from '../src/sim/towers.js';

test('mastery is offered only to an already maxed path in endless play', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const b = makeBuilding(s, 'crossbow', 5, 5); b.ups = [3, 0];
  assert.equal(canMaster(s, b, 0), false);
  s.endless = true;
  assert.equal(canMaster(s, b, 0), true);
  assert.equal(canMaster(s, b, 1), false);
  b.mastery = 0;
  assert.equal(canMaster(s, b, 0), false);
  assert.equal(masteryTier('hq', 0), null);
});

test('each mastery path increases effect while consuming twice the ammunition per shot', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  for (const type of Object.keys(CONFIG.buildings)) {
    const d = CONFIG.buildings[type];
    if (!d.tower || !d.paths) continue;
    const b = makeBuilding(s, type, 5, 5);
    for (const path of [0, 1]) {
      b.ups = path ? [0, 3] : [3, 0];
      const before = towerStats(b), after = masterStats(before, path);
      assert.equal(after.ammoPerShot, before.ammoPerShot * 2, `${type} ${path}`);
      assert.ok(after.damage > before.damage || after.burnDps > before.burnDps || after.acidDps > before.acidDps, `${type} ${path}`);
      assert.ok(masteryTier(type, path).cost > d.paths[path].tiers.at(-1).cost);
      if (path === 1) assert.ok(after.interval < before.interval);
    }
  }
});

import { applyAction } from '../src/sim/actions.js';
import { nextTier, topTier, upgradeDelta } from '../src/sim/towers.js';
import { upgradeBalance } from '../src/sim/supply.js';
import { migrate } from '../src/sim/migrate.js';
import { SAVE_VERSION } from '../src/sim/state.js';

test('mastery action is endless-only, spends gold, preserves the old path and updates stats', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  const hq = s.buildings.find(b => b.type === 'hq');
  const b = makeBuilding(s, 'crossbow', hq.col + 2, hq.row); b.ups = [3, 0];
  s.buildings.push(b); s.netRev++; s.gold = 5000;
  const before = towerStats(b);
  assert.equal(applyAction(s, { type: 'upgradeTower', id: b.id, path: 0 }).ok, false);
  s.endless = true;
  for (const stage of CONFIG.maps[s.mapId].campaign.learn ?? []) s.learned[stage.id] = true;
  assert.equal(topTier(s), 4);
  const offer = nextTier(b, 0, s);
  assert.equal(offer.tier, 4);
  const preview = upgradeDelta(b.type, b.ups, 0, s);
  assert.ok(preview.rows.some(row => row.key === 'ammo' && row.to > row.from));
  const balance = upgradeBalance(s, b, 0);
  assert.ok(balance && balance.withUp > balance.need);
  const gold = s.gold;
  assert.equal(applyAction(s, { type: 'upgradeTower', id: b.id, path: 0 }).ok, true);
  assert.equal(b.mastery, 0);
  assert.deepEqual(b.ups, [3, 0]);
  assert.equal(s.gold, gold - offer.cost);
  assert.equal(towerStats(b).ammoPerShot, before.ammoPerShot * 2);
  assert.ok(towerStats(b).damage > before.damage);
  assert.equal(applyAction(s, { type: 'upgradeTower', id: b.id, path: 0 }).ok, false);
});

test('old saves gain no mastery and existing progress survives v29 migration', () => {
  const s = createState(5, 'kohlental', 'normal', 'campaign');
  const b = makeBuilding(s, 'crossbow', 5, 5); b.ups = [2, 1]; delete b.mastery;
  s.buildings.push(b); s.saveVersion = 29; s.gold = 123;
  const loaded = migrate(s);
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.equal(b.mastery, null);
  assert.deepEqual(b.ups, [2, 1]);
  assert.equal(loaded.gold, 123);
});

test('maps without tier-three research permit that prerequisite only in endless mode', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  for (const stage of CONFIG.maps[s.mapId].campaign.learn ?? []) s.learned[stage.id] = true;
  const b = makeBuilding(s, 'crossbow', 5, 5); b.ups = [2, 0]; s.buildings.push(b); s.gold = 5000;
  assert.equal(applyAction(s, { type: 'upgradeTower', id: b.id, path: 0 }).ok, false);
  s.endless = true;
  assert.equal(applyAction(s, { type: 'upgradeTower', id: b.id, path: 0 }).ok, true);
  assert.deepEqual(b.ups, [3, 0]);
  const restricted = createState(1, 'kohlental', 'normal', 'campaign', null, ['noResearch']);
  for (const stage of CONFIG.maps[restricted.mapId].campaign.learn ?? []) restricted.learned[stage.id] = true;
  const other = makeBuilding(restricted, 'crossbow', 5, 5); other.ups = [2, 0]; restricted.buildings.push(other); restricted.gold = 5000; restricted.endless = true;
  assert.equal(applyAction(restricted, { type: 'upgradeTower', id: other.id, path: 0 }).ok, false);
});

import { drawMasteryMark } from '../src/masteryview.js';
test('mastery paths draw distinct marks and ordinary towers draw none', () => {
  const ops = [];
  const ctx = Object.fromEntries(['save', 'restore', 'beginPath', 'closePath', 'fill', 'stroke', 'moveTo', 'lineTo'].map(name => [name, (...args) => ops.push([name, ...args])]));
  drawMasteryMark(ctx, { mastery: null }, 0, 0, 48);
  assert.equal(ops.length, 0);
  drawMasteryMark(ctx, { mastery: 0 }, 0, 0, 48);
  const pathZero = ops.filter(([name]) => name === 'lineTo').length;
  ops.length = 0;
  drawMasteryMark(ctx, { mastery: 1 }, 0, 0, 48);
  assert.notEqual(ops.filter(([name]) => name === 'lineTo').length, pathZero);
});

test('the second mastery path is independent and still blocks a third tier on the other path', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  for (const stage of CONFIG.maps[s.mapId].campaign.learn ?? []) s.learned[stage.id] = true;
  const b = makeBuilding(s, 'crossbow', 5, 5); b.ups = [2, 3]; s.buildings.push(b); s.gold = 5000; s.endless = true;
  const before = towerStats(b);
  assert.equal(applyAction(s, { type: 'upgradeTower', id: b.id, path: 1 }).ok, true);
  assert.equal(b.mastery, 1);
  assert.ok(towerStats(b).interval < before.interval);
  assert.equal(towerStats(b).ammoPerShot, before.ammoPerShot * 2);
  assert.equal(applyAction(s, { type: 'upgradeTower', id: b.id, path: 0 }).ok, false);
});
