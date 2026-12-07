import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { pointOnPath } from '../src/sim/map.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createState, SAVE_VERSION, step } from '../src/sim/state.js';
import { planNight } from '../src/sim/waves.js';
import { DT } from './helpers.js';

function enemy(state, path, type, d, hp = CONFIG.enemies[type].hp) {
  const pos = pointOnPath(path, d);
  return { id: state.nextId++, type, pathId: path.id, d, off: 0,
    x: pos.x, y: pos.y, ux: pos.ux, uy: pos.uy, hp, maxHp: CONFIG.enemies[type].hp,
    cd: 0, target: null, hit: 0 };
}

test('the first 30 Endlos nights introduce the full roster and one boss at each milestone', () => {
  const s = createState(31, 'normal', 'endless');
  const seen = new Set();
  const bosses = { 10: 'king', 20: 'hydra', 30: 'darkness' };
  assert.equal(CONFIG.nights.waves.length, CONFIG.nights.victoryNight);
  assert.equal(CONFIG.nights.waves.length, 30);
  for (let night = 1; night <= CONFIG.nights.victoryNight; night++) {
    const wave = planNight(s, night);
    const actual = wave.queue.filter(({ type }) => CONFIG.enemies[type].boss);
    assert.deepEqual(actual.map(({ type }) => type), bosses[night] ? [bosses[night]] : []);
    if (actual.length) {
      const [boss] = actual;
      assert.equal(wave.attacks.find(({ pathId }) => pathId === boss.pathId).counts[boss.type], 1);
    }
    for (const entry of wave.queue) seen.add(entry.type);
  }
  assert.deepEqual([...seen].sort(), Object.keys(CONFIG.enemies).sort());
});

test('a ram damages a wall triple while a bat flies past it', () => {
  const s = createState(23);
  const path = s.paths[0];
  const { slot, d } = path.walls[0];
  assert.ok(applyAction(s, { type: 'build', slot, building: 'palisade' }).ok);
  assert.ok(applyAction(s, { type: 'startNight' }).ok);
  s.wave.queue = [{ t: 100, type: 'raider', pathId: path.id }];
  const ram = enemy(s, path, 'ram', d - CONFIG.enemies.ram.reach);
  const bat = enemy(s, path, 'bat', d - CONFIG.enemies.bat.reach);
  const hp = s.slots[slot].building.hp;
  s.enemies.push(ram, bat);
  step(s, DT);
  assert.equal(s.slots[slot].building.hp, hp - CONFIG.enemies.ram.damage * CONFIG.enemies.ram.wallDamage);
  assert.ok(bat.d > d - CONFIG.enemies.bat.reach);
  assert.equal(bat.target, null);
});

test('a shaman heals a nearby wounded ally with a cooldown and never heals itself', () => {
  const s = createState(41);
  const path = s.paths[0];
  assert.ok(applyAction(s, { type: 'startNight' }).ok);
  s.wave.queue = [{ t: 100, type: 'raider', pathId: path.id }];
  const shaman = enemy(s, path, 'shaman', 1, 22);
  const ally = enemy(s, path, 'ogre', 20, 20);
  s.enemies.push(shaman, ally);
  step(s, DT);
  assert.equal(ally.hp, 20 + CONFIG.enemies.shaman.support.amount);
  assert.equal(shaman.hp, 22);
  step(s, DT);
  assert.equal(ally.hp, 20 + CONFIG.enemies.shaman.support.amount);
});

test('an eight-night victory continues at night 9 and an interrupted battle resumes unchanged', () => {
  const s = createState(1);
  s.saveVersion = 5;
  s.phase = 'won';
  s.night = 8;
  s.council.points = 3;
  const resumed = deserialize(serialize(s));
  assert.equal(resumed.saveVersion, SAVE_VERSION);
  assert.equal(resumed.phase, 'day');
  assert.equal(resumed.night, 9);
  assert.equal(resumed.wave.night, 9);
  assert.equal(resumed.council.points, 3);
  assert.ok(applyAction(resumed, { type: 'startNight' }).ok);
  step(resumed, DT);
  resumed.saveVersion = 5;
  const migrated = deserialize(serialize(resumed));
  assert.equal(migrated.phase, 'night');
  assert.deepEqual(migrated.enemies, resumed.enemies);
  assert.deepEqual(migrated.wave, resumed.wave);
});
