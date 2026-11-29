// SL-007: chain C (oil -> fire oil), flamethrower with burning, flyer and shield bearer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { spawnEnemy, damageEnemy, findTarget } from '../src/sim/combat.js';
import { getMap, pointOnPath } from '../src/sim/map.js';
import { deserialize } from '../src/sim/save-format.js';
import { DT, run, playBot, solidB, SOLID_C } from './helpers.js';

const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });
const FL = CONFIG.buildings.flamer;

function rich() {
  const s = createState(1);
  s.gold = 100000;
  s.fp = 10000;
  s.countdown = 1e9;
  return s;
}

/** Path distance of the first point on the lane y = laneY with x >= minX. */
function posAt(s, laneY, minX) {
  const map = getMap(s.mapId);
  const p = { x: 0, y: 0 };
  for (let d = 0; d < map.pathLen; d += 0.02) {
    pointOnPath(map, d, p);
    if (Math.abs(p.y - laneY) < 1e-6 && p.x >= minX) return d;
  }
  throw new Error('lane not found');
}

function frozen(s, type, pos, hpMul = 50) {
  spawnEnemy(s, type, hpMul);
  const e = s.enemies.at(-1);
  e.pos = pos;
  e.slowT = 1e9;
  e.slowF = 0;
  pointOnPath(getMap(s.mapId), pos, e);
  return e;
}

test('chain C needs chain B first, then unlocks pump, refinery and flamethrower', () => {
  const s = rich();
  assert.match(applyAction(s, { type: 'research', node: 'chainC' }).reason, /Kette B/);
  assert.match(build(s, 'flamer', 9, 5).reason, /Kette C/);
  applyAction(s, { type: 'research', node: 'chainB' });
  assert.equal(applyAction(s, { type: 'research', node: 'chainC' }).ok, true);
  assert.equal(build(s, 'flamer', 9, 5).ok, true);
});

test('refinery turns 1 oil into 4 fire oil; the pump only works on oil', () => {
  const s = rich();
  s.tech.chainB = true; s.tech.chainC = true;
  build(s, 'refinery', 10, 10);
  const r = s.buildings.at(-1);
  r.input.oil = 1;
  run(s, CONFIG.buildings.refinery.recipe.time + DT);
  assert.equal(r.made.fireoil, 4);
  assert.match(build(s, 'pump', 11, 7).reason, /Ölquelle/);
});

test('flamethrower: hits every ground enemy in the cone, sets it on fire, skips flyers', () => {
  const s = rich();
  s.tech.chainB = true; s.tech.chainC = true;
  build(s, 'flamer', 9, 5); // centre 9.5 / 5.5, the top lane runs at y = 4.5
  const f = s.buildings.at(-1);
  f.input.fireoil = 12;
  const base = posAt(s, 4.5, 9.5);
  const a = frozen(s, 'runner', base);
  const b = frozen(s, 'runner', base + 0.4);
  const air = frozen(s, 'flyer', base + 0.2);
  step(s, DT);
  assert.equal(f.shots, 1);
  for (const e of [a, b]) {
    assert.ok(e.hp < e.maxHp, 'ground enemy hit');
    assert.ok(e.burnT > 0, 'burning');
  }
  assert.equal(air.hp, air.maxHp, 'flyer untouched');
  // Burning keeps hurting after the flamer runs dry.
  f.input.fireoil = 0;
  const hp = a.hp;
  run(s, FL.tower.burnTime * 0.9);
  assert.ok(a.hp < hp, 'damage over time');
  // Fire oil per shot is fractional: 4 shots per unit.
  assert.equal(FL.tower.ammoPerShot, 0.25);
});

test('armour reduces every burn tick, "Panzerbrecher" ignores it', () => {
  const s = rich();
  s.tech.chainB = true; s.tech.chainC = true;
  build(s, 'flamer', 9, 5);
  const f = s.buildings.at(-1);
  const e = frozen(s, 'beetle', posAt(s, 4.5, 9.5));
  e.burnT = 1.2; e.burnDps = 6; e.burnSrc = f.id; e.burnPierce = 0;
  let hp = e.hp;
  run(s, 1);
  const armoured = hp - e.hp;
  e.burnT = 1.2; e.burnAcc = 0; e.burnPierce = 10;
  hp = e.hp;
  run(s, 1);
  const pierced = hp - e.hp;
  assert.ok(pierced > armoured, `pierced ${pierced} > armoured ${armoured}`);
  assert.equal(pierced, 6);
});

test('Brandpfütze: burning puddles on the path set walking enemies on fire', () => {
  const s = rich();
  s.tech.chainB = true; s.tech.chainC = true;
  build(s, 'flamer', 9, 5);
  const f = s.buildings.at(-1);
  f.ups = [2, 0];
  f.input.fireoil = 12;
  frozen(s, 'runner', posAt(s, 4.5, 9.5), 1000);
  step(s, DT);
  assert.equal(s.puddles.length, 1);
  const p = s.puddles[0];
  s.enemies.length = 0;
  f.input.fireoil = 0;
  spawnEnemy(s, 'runner', 50);
  const e = s.enemies.at(-1);
  e.pos = posAt(s, 4.5, p.x - 0.1);
  pointOnPath(getMap(s.mapId), e.pos, e);
  step(s, DT);
  assert.ok(e.burnT > 0, 'walked into the puddle');
  run(s, CONFIG.combat.puddleLife + 0.1);
  assert.equal(s.puddles.length, 0, 'puddles burn out');
});

test('flyer: mortars and their mines ignore it, crossbows hit it', () => {
  const s = rich();
  spawnEnemy(s, 'flyer', 1);
  const e = s.enemies[0];
  e.x = 5; e.y = 5;
  assert.equal(findTarget(s, 5, 6, 3, 'first', 0, true), null, 'ground-only weapons ignore flyers');
  assert.equal(findTarget(s, 5, 6, 3, 'first', 0, false), e);
  assert.equal(CONFIG.buildings.mortar.tower.ground, true);
});

test('shield bearer: the shield absorbs damage first and grows with the wave', () => {
  const s = rich();
  spawnEnemy(s, 'shield', 1);
  const e = s.enemies[0];
  assert.equal(e.shield, CONFIG.enemies.shield.shield);
  damageEnemy(s, e, 10);
  assert.equal(e.hp, e.maxHp, 'hp untouched while the shield holds');
  assert.equal(e.shield, CONFIG.enemies.shield.shield - 10);
  damageEnemy(s, e, CONFIG.enemies.shield.shield);
  assert.equal(e.shield, 0);
  assert.equal(e.hp, e.maxHp - 10);
  spawnEnemy(s, 'shield', 5);
  assert.ok(s.enemies.at(-1).shield > CONFIG.enemies.shield.shield);
});

test('lab: fire oil gives 2 FP', () => {
  const s = rich();
  s.fp = 0;
  s.buildings[0].store.bolts = 0;
  build(s, 'lab', 10, 10);
  const lab = s.buildings.at(-1);
  lab.input.fireoil = 1;
  run(s, CONFIG.buildings.lab.lab.time + DT);
  assert.equal(s.fp, 2);
});

test('migration v6 -> v7: puddles list, new goods in HQ and lab', () => {
  const s = rich();
  build(s, 'lab', 10, 10);
  const old = JSON.parse(JSON.stringify(s));
  old.saveVersion = 6;
  delete old.puddles;
  for (const g of ['oil', 'fireoil']) { delete old.buildings[0].store[g]; delete old.buildings[0].incoming[g]; }
  const lab = old.buildings.find((b) => b.type === 'lab');
  delete lab.input.fireoil; delete lab.incoming.fireoil; delete lab.req.fireoil;
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.deepEqual(back.puddles, []);
  assert.equal(back.buildings[0].store.fireoil, 0);
  assert.equal(back.buildings.find((b) => b.type === 'lab').input.fireoil, 0);
  run(back, 2);
});

test('balance: without chain C the late waves break through, with it the bot holds wave 30', () => {
  const noC = playBot(solidB(25, true), { untilWave: 30 });
  assert.equal(noC.phase, 'lost');
  assert.ok(noC.wave > 20, `holds to wave ${noC.wave}`);
  const withC = playBot(SOLID_C, { untilWave: 30, spend: true });
  assert.equal(withC.phase, 'build', `survives wave 30 (lost in wave ${withC.wave})`);
  assert.ok(withC.buildings.some((b) => b.type === 'flamer'));
});
