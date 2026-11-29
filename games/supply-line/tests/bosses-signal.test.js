// SL-009: bosses in waves 20 and 40 (release a brood on death), signal tower (+15 % range).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { spawnEnemy, damageEnemy } from '../src/sim/combat.js';
import { signalFactor } from '../src/sim/towers.js';
import { waveGroups } from '../src/sim/waves.js';
import { kindOf } from '../src/sim/buildings.js';

const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });

test('bosses come in wave 20 (Dampfkoloss) and wave 40 (Eiserner Leviathan)', () => {
  assert.ok(waveGroups(20).some((g) => g.type === 'colossus' && g.count === 1));
  assert.ok(waveGroups(40).some((g) => g.type === 'leviathan' && g.count === 1));
  for (let n = 1; n <= 40; n++) {
    if (n === 20 || n === 40) continue;
    assert.ok(!waveGroups(n).some((g) => CONFIG.enemies[g.type].boss), `no boss in wave ${n}`);
  }
});

test('a boss releases its brood where it falls', () => {
  const s = createState(1);
  s.waveHp = 2;
  spawnEnemy(s, 'colossus', 1, 30);
  const boss = s.enemies[0];
  damageEnemy(s, boss, boss.hp + 100);
  const brood = s.enemies.filter((e) => e.hp > 0);
  const [[type, count]] = CONFIG.enemies.colossus.spawnOnDeath;
  assert.equal(brood.length, count);
  assert.ok(brood.every((e) => e.type === type && Math.abs(e.pos - 30) <= 0.6 + 1e-9));
  assert.equal(brood[0].maxHp, Math.round(CONFIG.enemies[type].hp * 2), 'brood scales with the wave');
  assert.equal(s.gold, CONFIG.economy.startGold + CONFIG.enemies.colossus.gold);
});

test('bosses are armoured and cost many lives', () => {
  for (const id of ['colossus', 'leviathan']) {
    const d = CONFIG.enemies[id];
    assert.ok(d.boss && d.armor >= 4 && d.leak >= 5, id);
  }
});

test('signal tower: needs research, boosts tower range within its radius, no stacking', () => {
  const s = createState(1);
  s.gold = 10000;
  s.countdown = 1e9;
  assert.match(build(s, 'signal', 10, 10).reason, /Signaltechnik/);
  s.fp = 1000;
  assert.equal(applyAction(s, { type: 'research', node: 'signal' }).ok, true);
  build(s, 'crossbow', 9, 5);
  const near = s.buildings.at(-1);
  assert.equal(build(s, 'crossbow', 7, 10).ok, true);
  const far = s.buildings.at(-1);
  assert.equal(signalFactor(s, near), 1);
  assert.equal(build(s, 'signal', 10, 6).ok, true);
  assert.equal(kindOf('signal'), 'support');
  assert.equal(signalFactor(s, near), 1 + CONFIG.buildings.signal.support.rangeBonus);
  assert.equal(signalFactor(s, far), 1, 'out of reach');
  build(s, 'signal', 10, 4 + 1);
  assert.equal(signalFactor(s, near), 1 + CONFIG.buildings.signal.support.rangeBonus, 'two signals do not stack');
});
