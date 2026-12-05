// SL-026 part 1: "Wirkung" (towerPower) rates every tier, the preview compares it per gold with a new tower.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { statsFor, towerPower, upgradeValue, upgradeDelta } from '../src/sim/towers.js';

const TOWERS = Object.keys(CONFIG.buildings).filter((t) => CONFIG.buildings[t].paths);

test('every tier on every path raises the Wirkung', () => {
  assert.ok(TOWERS.length >= 4);
  for (const t of TOWERS) {
    for (const path of [0, 1]) {
      for (let k = 0; k < 4; k++) { // tier 4 = the Meisterstück (SLC-017, endless only)
        const ups = path === 0 ? [k, 0] : [0, k];
        const v = upgradeValue(t, ups, path);
        assert.ok(v.gain > 0.1, `${t} path ${path} tier ${k + 1}: +${Math.round(v.gain * 100)} %`);
        assert.ok(Number.isFinite(v.perGold) && v.perGold > 0);
      }
      assert.equal(upgradeValue(t, path === 0 ? [4, 0] : [0, 4], path), null, 'nothing after the Meisterstück');
    }
  }
});

test('Wirkung counts reach, area and control, not only damage per minute', () => {
  const base = statsFor('crossbow', 0, 0);
  const base0 = statsFor('flamer', 0, 0);
  const far = statsFor('flamer', 0, 1); // Hochdruck: range only
  assert.ok(Math.abs(towerPower(far) / towerPower(base0) - far.range / base0.range) < 1e-9);
  assert.ok(base.range > 0);
  const smoke = statsFor('mortar', 0, 1); // Rauch: slows
  assert.ok(towerPower(smoke) > towerPower(statsFor('mortar', 0, 0)));
  const stun = statsFor('tesla', 0, 1); // Betäubung
  assert.ok(towerPower(stun) > towerPower(statsFor('tesla', 0, 0)));
});

test('perGold compares the added Wirkung with a new tower of the same type', () => {
  const t = 'crossbow';
  const v = upgradeValue(t, [0, 0], 1);
  const p0 = towerPower(statsFor(t, 0, 0));
  const p1 = towerPower(statsFor(t, 0, 1));
  const cost = CONFIG.buildings[t].paths[1].tiers[0].cost;
  assert.ok(Math.abs(v.perGold - ((p1 - p0) / cost) / (p0 / CONFIG.buildings[t].cost)) < 1e-9);
  const d = upgradeDelta(t, [0, 0], 1);
  assert.equal(d.perGold, v.perGold);
  assert.deepEqual(d.power, [p0, p1]);
});
