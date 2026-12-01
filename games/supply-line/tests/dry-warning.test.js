// QA 2026-12-01: at the start of wave 1 the banner flashed two different dry warnings for 1.5 s,
// although the bolts were on the way and no tower stood empty in the fight.
// A dry tower warns only when it really must fire without ammo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { centerOf } from '../src/sim/network.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { warning, dryMatters } from '../src/hints.js';

const W = CONFIG.dryWarning;
const camp = () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.phase = 'wave';
  s.waveTime = 0;
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0;
  return s;
};
const dryTower = (s, col = 9, row = 5) => {
  const b = makeBuilding(s, 'crossbow', col, row);
  b.status = 'noAmmo';
  s.buildings.push(b);
  return b;
};

test('first moment of a wave: a dry tower without enemies in range gives no warning', () => {
  const s = camp();
  const b = dryTower(s);
  s.waveTime = b.dry = W.minDry - 0.5;
  assert.equal(dryMatters(s, b), false);
  assert.equal(warning(s), null);
  s.waveTime = b.dry = W.minDry;
  assert.equal(dryMatters(s, b), true, `dry for ${W.minDry} s of the wave`);
  assert.equal(warning(s).short, 'Eine Armbrust ohne Bolzen');
});

test('dry time of the build phase does not count', () => {
  const s = camp();
  const b = dryTower(s);
  b.dry = 30; // waited for its first bolts the whole build phase
  s.waveTime = 1;
  assert.equal(warning(s), null);
});

test('an enemy in range of a dry tower warns at once', () => {
  const s = camp();
  const b = dryTower(s);
  spawnEnemy(s, 'runner', 1);
  const c = centerOf(b);
  Object.assign(s.enemies[0], { x: c.x + 0.5, y: c.y });
  assert.equal(dryMatters(s, b), true);
  assert.equal(warning(s).focus, b.id);
});

test('bolts on the way: no warning, until the carrier is late', () => {
  const s = camp();
  const b = dryTower(s);
  b.incoming.bolts = 3;
  s.waveTime = b.dry = W.minDry + 1;
  assert.equal(warning(s), null, 'the bolts are on the way');
  s.waveTime = b.dry = W.slowDry;
  assert.equal(warning(s).id, 'dry:crossbow', 'the carrier is late: warn');
});

test('tutorial build, wave called at once: no warning flashes at the wave start', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  for (const [building, col, row] of [['sawmill', 11, 7], ['boltshop', 10, 9], ['crossbow', 9, 5], ['crossbow', 7, 11]]) {
    assert.ok(applyAction(s, { type: 'build', building, col, row }).ok, building);
  }
  applyAction(s, { type: 'startWave' });
  const dt = 1 / CONFIG.sim.tickRate;
  let dry = 0;
  for (let i = 0; i < 60 * CONFIG.sim.tickRate && s.phase === 'wave'; i++) {
    step(s, dt);
    if (s.buildings.some((b) => b.status === 'noAmmo')) dry++;
    assert.equal(warning(s), null, `warning at ${s.waveTime.toFixed(1)} s`);
  }
  assert.ok(dry > 0, 'the towers were dry for a moment (the case QA saw)');
});
