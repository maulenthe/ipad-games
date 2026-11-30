// SL-008: chain D (copper + coal -> coils), Tesla coil with chain lightning, healer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { towerStats } from '../src/sim/towers.js';
import { getMap, pointOnPath } from '../src/sim/map.js';
import { deserialize } from '../src/sim/save-format.js';
import { DT, run } from './helpers.js';

const build = (s, building, col, row) => applyAction(s, { type: 'build', building, col, row });
const TE = CONFIG.buildings.tesla;
const C = CONFIG.combat;

function rich() {
  const s = createState(1);
  s.gold = 100000;
  s.fp = 10000;
  s.countdown = 1e9;
  for (const n of ['chainB', 'chainC', 'chainD']) s.tech[n] = true;
  return s;
}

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

test('chain D needs chain C; winder makes 1 coil from 1 copper + 1 coal', () => {
  const s = createState(1);
  s.fp = 10000;
  assert.match(applyAction(s, { type: 'research', node: 'chainD' }).reason, /Kette C/);
  const t = rich();
  t.countdown = 1e9;
  build(t, 'winder', 10, 10);
  const w = t.buildings.at(-1);
  w.input.copper = 1;
  run(t, 2);
  assert.equal(w.status, 'noInput', 'copper alone is not enough');
  w.input.coal = 1;
  run(t, CONFIG.buildings.winder.recipe.time + DT);
  assert.equal(w.made.coils, 1);
  assert.match(build(t, 'coppermine', 11, 7).reason, /Kupferader/);
});

test('Tesla: chain lightning hits the target and jumps on, damage falls per jump', () => {
  const s = rich();
  build(s, 'tesla', 9, 5);
  const t = s.buildings.at(-1);
  t.input.coils = 6;
  const base = posAt(s, 4.5, 9);
  const hit = [0, 1, 2, 3, 4].map((i) => frozen(s, 'runner', base + i * 0.7));
  step(s, DT);
  assert.equal(t.shots, 1);
  const lost = hit.map((e) => e.maxHp - e.hp);
  assert.equal(lost.filter((n) => n > 0).length, 1 + TE.tower.chain, 'target + 2 jumps');
  const sorted = lost.filter((n) => n > 0).sort((a, b) => b - a);
  assert.ok(Math.abs(sorted[1] - sorted[0] * C.jumpFalloff) < 1e-6, 'each jump is weaker');
});

test('Tesla hits flyers and breaks shields twice as fast; 1 coil per 6 discharges', () => {
  const s = rich();
  build(s, 'tesla', 9, 5);
  const t = s.buildings.at(-1);
  t.input.coils = 6;
  const base = posAt(s, 4.5, 9.5);
  const flyer = frozen(s, 'flyer', base);
  step(s, DT);
  assert.ok(flyer.hp < flyer.maxHp, 'flyer hit');
  s.enemies.length = 0;
  const sh = frozen(s, 'shield', base, 1);
  const before = sh.shield;
  t.cooldown = 0;
  step(s, DT);
  assert.equal(before - sh.shield, Math.min(before, TE.tower.damage * TE.tower.shieldMul));
  // Ammo: 6 discharges use one coil.
  const u = rich();
  build(u, 'tesla', 9, 5);
  const tu = u.buildings.at(-1);
  tu.input.coils = 1;
  const far = frozen(u, 'runner', posAt(u, 4.5, 9.5), 1000);
  for (let i = 0; i < 6; i++) { tu.cooldown = 0; step(u, DT); }
  assert.equal(tu.shots, 6);
  assert.equal(tu.input.coils, 0);
  assert.ok(far.hp < far.maxHp);
});

test('Tesla upgrades: more jumps, stun, pulse around the target', () => {
  assert.equal(towerStats({ type: 'tesla', ups: [2, 0] }).chain, TE.tower.chain + 4);
  assert.equal(towerStats({ type: 'tesla', ups: [3, 0] }).damage, towerStats({ type: 'tesla', ups: [2, 0] }).damage * 2);
  assert.equal(towerStats({ type: 'tesla', ups: [0, 2] }).shieldMul, 4);
  const s = rich();
  build(s, 'tesla', 9, 5);
  const t = s.buildings.at(-1);
  t.ups = [0, 3];
  t.input.coils = 6;
  const base = posAt(s, 4.5, 9.5);
  const a = frozen(s, 'runner', base);
  a.slowT = 0;
  // An enemy close to the target but out of jump order: the chain is set to 0 jumps here.
  step(s, DT);
  assert.ok(a.stunT > 0, 'stunned');
  const pos = a.pos;
  run(s, TE.paths[1].tiers[0].set.stun * 0.5);
  assert.equal(a.pos, pos, 'a stunned enemy does not move');
  assert.ok(s.fx.some((f) => f.kind === 'pulse'), 'overload pulse');
});

test('healer: heals other enemies nearby, not itself', () => {
  const s = rich();
  const base = posAt(s, 4.5, 10);
  const h = frozen(s, 'healer', base, 1);
  const r = frozen(s, 'runner', base + 0.5, 1);
  r.hp = 1;
  h.hp = 1;
  run(s, C.healTick + DT);
  const d = CONFIG.enemies.healer;
  assert.ok(Math.abs(r.hp - (1 + r.maxHp * d.heal * C.healTick)) < 1e-6, `healed to ${r.hp}`);
  assert.equal(h.hp, 1, 'no self-heal');
});

test('migration v7 -> v8: copper and coils in HQ and lab', () => {
  const s = rich();
  build(s, 'lab', 10, 10);
  const old = JSON.parse(JSON.stringify(s));
  old.saveVersion = 7;
  for (const g of ['copper', 'coils']) { delete old.buildings[0].store[g]; delete old.buildings[0].incoming[g]; }
  const lab = old.buildings.find((b) => b.type === 'lab');
  delete lab.input.coils; delete lab.incoming.coils; delete lab.req.coils;
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.equal(back.buildings[0].store.coils, 0);
  assert.equal(back.buildings.find((b) => b.type === 'lab').input.coils, 0);
  run(back, 2);
});
