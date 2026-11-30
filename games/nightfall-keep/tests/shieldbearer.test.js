import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { pointOnPath } from '../src/sim/map.js';
import { createState, step } from '../src/sim/state.js';
import { planNight } from '../src/sim/waves.js';
import { archerCampaignBot, DT, runNight } from './helpers.js';

test('the attack preview introduces shields on night four and matches the spawned groups', () => {
  for (const campaign of ['short', 'citadel', 'endless']) {
    const state = createState(13, 'normal', campaign);
    assert.ok(!planNight(state, 3).queue.some(({ type }) => type === 'shieldbearer'));
    const wave = planNight(state, 4);
    const guards = wave.queue.filter(({ type }) => type === 'shieldbearer');
    assert.ok(guards.length > 0);
    for (const { pathId, counts } of wave.attacks) {
      assert.equal(counts.shieldbearer ?? 0, guards.filter(guard => guard.pathId === pathId).length);
    }
  }
  const classic = createState(13, 'normal', 'classic');
  assert.ok(!planNight(classic, 4).queue.some(({ type }) => type === 'shieldbearer'));
});

function singleGuard(state) {
  state.wave.queue = [{ t: 0, pathId: 0, type: 'shieldbearer' }];
  state.castle.cd = 100;
  assert.ok(applyAction(state, { type: 'startNight' }).ok);
  step(state, DT);
  const enemy = state.enemies[0];
  const path = state.paths[enemy.pathId];
  enemy.d = path.length - 105;
  enemy.off = 0;
  const point = pointOnPath(path, enemy.d);
  Object.assign(enemy, point);
  return enemy;
}

test('the shield cuts arrow damage and a nearby mage hits harder', () => {
  const bowRealm = createState(7);
  const guard = singleGuard(bowRealm);
  const arrow = { x: guard.x, y: guard.y, targetId: guard.id, damage: 20, speed: 520,
    tx: guard.x, ty: guard.y, pierce: 0, pierceTargets: 0 };
  bowRealm.projectiles.push(arrow);
  step(bowRealm, DT);
  assert.equal(guard.hp, guard.maxHp - arrow.damage * CONFIG.enemies.shieldbearer.arrowDamageFactor);

  const mageRealm = createState(7);
  const path = mageRealm.paths[0];
  const point = pointOnPath(path, path.length - 105);
  const { range, damage } = CONFIG.buildings.mage;
  const slot = mageRealm.slots.find(s => s.regionId === 0 && s.kind === 'build'
    && Math.hypot(s.x - point.x, s.y - point.y) < range - 10);
  assert.ok(applyAction(mageRealm, { type: 'build', slot: slot.id, building: 'mage' }).ok);
  const target = singleGuard(mageRealm);
  step(mageRealm, DT);
  assert.equal(target.hp, target.maxHp - damage * CONFIG.enemies.shieldbearer.magicDamageFactor);
});

test('a defense of bows alone takes castle damage by the sixth night', () => {
  const state = createState(7, 'normal', 'short');
  let damage = 0;
  while (state.phase === 'day' && state.night <= 6) {
    archerCampaignBot.day(state);
    runNight(state);
    damage += state.report.castleDamage;
  }
  assert.ok(damage > 0);
  assert.ok(state.slots.every(({ building }) => !building || building.type === 'archer' || building.type === 'house'));
});

test('trading a bow tower for one mage stops a concentrated shield attack', () => {
  function defendWith(building) {
    const state = createState(7, 'normal', 'short');
    state.night = 4;
    const path = state.paths[0];
    const wall = state.slots[path.walls[0].slot];
    const distance = slot => (slot.x - wall.x) ** 2 + (slot.y - wall.y) ** 2;
    const closest = state.slots.filter(slot => slot.regionId === 0 && slot.kind === 'build')
      .sort((a, b) => distance(a) - distance(b))[0];
    const queue = Array.from({ length: 4 }, (_, i) => ({ t: i * 0.15, pathId: 0, type: 'shieldbearer' }));
    state.wave = { night: state.night, attacks: [{ pathId: 0, counts: { shieldbearer: queue.length } }], queue, next: 0 };
    assert.ok(applyAction(state, { type: 'build', slot: wall.id, building: 'palisade' }).ok);
    assert.ok(applyAction(state, { type: 'build', slot: closest.id, building }).ok);
    runNight(state);
    return state.report.castleDamage;
  }
  assert.ok(defendWith('archer') > 0);
  assert.equal(defendWith('mage'), 0);
});
