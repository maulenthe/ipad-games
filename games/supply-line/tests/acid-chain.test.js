import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { checkPlacement, makeBuilding, isAvailable } from '../src/sim/buildings.js';
import { stepProduction } from '../src/sim/logistics.js';
import { spawnEnemy, stepTowers, stepEnemies } from '../src/sim/combat.js';
import { migrate } from '../src/sim/migrate.js';
import { getNetwork } from '../src/sim/network.js';
import { CONFIG } from '../src/config.js';
import { getMap } from '../src/sim/map.js';

test('saltworks requires the coast and the new chain stays on Salt Coast', () => {
  const s = createState(1, 'salzkueste', 'normal', 'campaign');
  s.tech.chainE = true; s.gold = 10000;
  // own shape 08.12.: the HQ stands on the spit, the lagoon begins on row 6
  assert.equal(checkPlacement(s, 'saline', 12, 5).ok, true);
  assert.equal(checkPlacement(s, 'saline', 13, 4).ok, false);
  assert.ok(applyAction(s, { type: 'build', building: 'saline', col: 12, row: 5 }).ok);
  assert.equal(isAvailable(createState(1, 'bergpass', 'normal', 'campaign'), 'acidSprayer'), false);
  assert.deepEqual(getMap('salzkueste').slopes, [], 'the coast must not inherit Mountain Pass slopes');
});

test('salt makes acid (no coal since 08.12.), sprayer applies corrosion alongside fire', () => {
  const s = createState(1, 'salzkueste', 'normal', 'campaign');
  s.tech.chainE = true; s.gold = 10000;
  const factory = makeBuilding(s, 'acidworks', 13, 4);
  factory.input.salt = 1;
  const tower = makeBuilding(s, 'acidSprayer', 9, 5);
  tower.input.acid = 4;
  s.buildings.push(factory, tower); s.netRev++;
  stepProduction(s, CONFIG.buildings.acidworks.recipe.time);
  assert.equal(factory.output.acid, 4);
  spawnEnemy(s, 'runner', 1, 9);
  const enemy = s.enemies[0];
  enemy.x = 9.5; enemy.y = 5.6; enemy.burnT = 1; enemy.burnDps = 1; enemy.burnAcc = 0;
  stepTowers(s, 0.05);
  assert.ok(enemy.corrosion?.remaining > 0);
  assert.ok(enemy.burnT > 0);
  const hp = enemy.hp;
  stepEnemies(s, CONFIG.logistics.acidPulseSeconds);
  assert.ok(enemy.hp < hp);
});

// Salzküste starts again since v40 (own shape): the old step is checked on the other acid map.
test('v26 saves keep the match and receive empty acid state', () => {
  const s = createState(42, 'hafenfestung', 'normal', 'campaign');
  s.saveVersion = 26;
  const hq = s.buildings.find((b) => b.type === 'hq');
  delete hq.store.salt; delete hq.store.acid;
  delete hq.incoming.salt; delete hq.incoming.acid;
  spawnEnemy(s, 'runner', 1, 0);
  const loaded = migrate(s);
  assert.equal(loaded.saveVersion, SAVE_VERSION);
  assert.equal(hq.store.salt, 0);
  assert.equal(hq.store.acid, 0);
  assert.equal(loaded.enemies[0].corrosion, null);
});

test('actual corrosion pulses hurt unarmoured enemies more than armour', () => {
  const s = createState(1, 'salzkueste', 'normal', 'campaign');
  spawnEnemy(s, 'runner', 1, 3);
  spawnEnemy(s, 'beetle', 1, 4);
  const [runner, beetle] = s.enemies;
  for (const e of s.enemies) e.corrosion = { remaining: 1, damagePerSecond: 6, elapsed: 0 };
  const r = runner.hp, b = beetle.hp;
  stepEnemies(s, CONFIG.logistics.acidPulseSeconds);
  assert.ok(r - runner.hp > b - beetle.hp, `runner ${r - runner.hp}, beetle ${b - beetle.hp}`);
});

test('both acid sprayer upgrade paths expose three distinct tiers', async () => {
  const { statsFor } = await import('../src/sim/towers.js');
  const spec = CONFIG.buildings.acidSprayer;
  assert.deepEqual(spec.paths.map((p) => p.tiers.length), [4, 4], '3 tiers + the Meisterstück (SLC-017, endless only)');
  assert.ok(statsFor('acidSprayer', 3, 0).acidDps > statsFor('acidSprayer', 0, 0).acidDps);
  assert.ok(statsFor('acidSprayer', 0, 3).range > statsFor('acidSprayer', 0, 0).range);
});

test('a previously built tower stays connected even on a new coal field', () => {
  const s = createState(3, 'hafenfestung', 'normal', 'campaign'); // Salzküste starts again since v40 (own shape)
  const tower = makeBuilding(s, 'crossbow', 17, 12);
  s.buildings.push(tower); s.netRev++;
  s.saveVersion = 26;
  migrate(s);
  assert.ok(s.buildings.includes(tower));
  assert.equal(getNetwork(s).online(tower), true);
});

test('the cone effect describes acid instead of reporting zero fire damage', async () => {
  const { coneEffect } = await import('../src/sim/corrosion.js');
  const { statsFor } = await import('../src/sim/towers.js');
  const acid = coneEffect(statsFor('acidSprayer', 0, 0));
  const flame = coneEffect(statsFor('flamer', 0, 0));
  assert.equal(acid.kind, 'acid');
  assert.ok(acid.damage > 0 && acid.duration > 0);
  assert.equal(flame.kind, 'burn');
  assert.ok(flame.damage > 0 && flame.duration > 0);
});
