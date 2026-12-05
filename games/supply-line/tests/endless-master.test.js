// SLC-017 Meisterstück (Endlos II) and the endless floor (SLC-003 rule): only in endless, every tower path gets a
// 4th tier – much stronger, much hungrier. The first endless wave is never weaker than the victory wave.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { applyAction } from '../src/sim/actions.js';
import { statsFor, topTier, checkTowerUpgrade, nextTier, upgradeDelta, endlessWave } from '../src/sim/towers.js';
import { waveSpec, waveCount } from '../src/sim/waves.js';
import { waveStrength } from '../src/sim/endless.js';

const U = CONFIG.upgrades;
const M = U.master;
const tower = (s, type = 'crossbow', ups = [0, 3]) => {
  const b = makeBuilding(s, type, 2, 2);
  b.ups = ups;
  s.buildings.push(b);
  return b;
};
const endless = (mapId = 'eisenkessel', rules = 'campaign', held = M.afterWave) => {
  const s = createState(1, mapId, 'normal', rules);
  s.endless = true;
  s.wave = waveCount(s) + held;
  s.phase = 'build';
  s.gold = 5000;
  return s;
};

test('every tower path has the Meisterstück as tier 4: ×2.2 damage, ×2 ammo, cost = tier 3 × 1.5', () => {
  for (const [type, d] of Object.entries(CONFIG.buildings)) {
    for (const p of d.paths ?? []) {
      const m = p.tiers[3];
      assert.ok(m?.master, `${type} ${p.name}`);
      assert.equal(m.cost, Math.round((p.tiers[2].cost * M.costMul) / 5) * 5);
    }
    if (!d.paths) continue;
    const top = statsFor(type, 3, 2);
    const master = statsFor(type, 4, 2);
    assert.ok(Math.abs(master.ammoPerShot - top.ammoPerShot * 2) < 1e-9, `${type}: ammo ×2`);
    for (const k of ['damage', 'burnDps', 'acidDps']) assert.ok(Math.abs(master[k] - top[k] * M.mul[k]) < 1e-9, `${type}: ${k}`);
  }
});

test('outside endless nothing changes: campaign stops at tier 2, free play at tier 3', () => {
  const camp = createState(1, 'eisenkessel', 'normal', 'campaign');
  assert.equal(topTier(camp), U.otherMax);
  const free = createState(1, 'kohlental', 'normal', 'classic');
  assert.equal(topTier(free), U.maxTier);
  const b = tower(free, 'crossbow', [0, 3]);
  free.gold = 5000;
  assert.equal(checkTowerUpgrade(free, b, 1).rule, 'max');
});

test('endless: tier 3 needs no research on a campaign map, the Meisterstück comes after endless wave 3', () => {
  const s = endless('eisenkessel', 'campaign', 0);
  assert.equal(topTier(s), 4);
  const b2 = tower(s, 'crossbow', [0, 2]);
  assert.ok(checkTowerUpgrade(s, b2, 1).ok, 'tier 3 without „Meisterstufe“ (the campaign never offers it)');
  const b = tower(s, 'crossbow', [0, 3]);
  assert.equal(nextTier(b, 1, s).master, true);
  const early = checkTowerUpgrade(s, b, 1);
  assert.equal(early.rule, 'wave');
  assert.match(early.reason, /Endlos-Welle 3/);
  s.wave = waveCount(s) + M.afterWave;
  assert.equal(endlessWave(s), M.afterWave);
  const r = applyAction(s, { type: 'upgradeTower', id: b.id, path: 1 });
  assert.ok(r.ok, r.reason);
  assert.deepEqual(b.ups, [0, 4]);
  assert.equal(checkTowerUpgrade(s, b, 1).rule, 'max', 'one Meisterstück per path');
  // the Bloons rule stays: the other path never goes beyond tier 2
  const other = tower(s, 'crossbow', [2, 3]);
  assert.equal(checkTowerUpgrade(s, other, 0).rule, 'other');
});

test('endless free play: tier 3 still needs the research there („Meisterstufe“ is on offer)', () => {
  const s = endless('kohlental', 'classic', 5);
  const b = tower(s, 'crossbow', [0, 2]);
  assert.equal(checkTowerUpgrade(s, b, 1).rule, 'tech');
});

test('the card shows the trade-off: damage up, ammo per minute doubled', () => {
  const d = upgradeDelta('mortar', [3, 0], 0);
  assert.ok(d.dpm[1] > d.dpm[0] * 2, 'more than double damage per minute');
  assert.ok(d.rows.some((r) => r.key === 'ammo' || /Munition|ammo/i.test(r.label)), 'ammo row');
});

test('SLC-003 floor: the first endless wave is never weaker than the victory wave, the floor rises', () => {
  const ctxs = [...CONFIG.campaign.order.map((id) => createState(1, id, 'normal', 'campaign')), createState(1, 'kohlental', 'normal', 'classic')];
  for (const s of ctxs) {
    const n = waveCount(s);
    const [bS, bC] = waveStrength(waveSpec(n, s));
    for (let k = 1; k <= 12; k++) {
      const [S, C] = waveStrength(waveSpec(n + k, s));
      assert.ok(C >= bC, `${s.mapId}/${s.rules} endless ${k}: ${C} enemies < ${bC}`);
      assert.ok(S >= bS * (1 + CONFIG.waves.endlessFloor.growth) ** (k - 1) - 1e-6, `${s.mapId}/${s.rules} endless ${k}: strength ${Math.round(S)}`);
    }
  }
});
