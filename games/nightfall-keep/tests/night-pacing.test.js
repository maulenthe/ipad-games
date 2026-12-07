import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { canAdvanceApproach } from '../src/sim/combat.js';
import { startNight } from '../src/sim/day.js';
import { pointOnPath } from '../src/sim/map.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { createState, finishBattle, step } from '../src/sim/state.js';
import { DT } from './helpers.js';

function approachingShieldbearer(state = createState(7, 'normal', 'citadel')) {
  const path = state.paths[0];
  startNight(state);
  state.wave.queue = [{ t: 0, pathId: path.id, type: 'shieldbearer' }];
  state.wave.next = 1;
  const def = CONFIG.enemies.shieldbearer;
  state.enemies.push({ id: state.nextId++, type: 'shieldbearer', pathId: path.id, d: 0, off: 0,
    ...pointOnPath(path, 0), hp: def.hp, maxHp: def.hp, cd: 0, target: null, hit: 0 });
  return state;
}

test('only the final quiet approach advances more than one tick', () => {
  const state = approachingShieldbearer();
  assert.equal(canAdvanceApproach(state), true);
  const stillComing = structuredClone(state);
  stillComing.wave.queue.push(...Array.from({ length: 2 }, () => ({ t: 30, pathId: 0, type: 'raider' })));
  assert.equal(canAdvanceApproach(stillComing), false);
  const boss = structuredClone(state);
  boss.enemies[0].type = 'king';
  assert.equal(canAdvanceApproach(boss), false);
  step(state, DT);
  assert.ok(Math.abs(state.nightTime - CONFIG.nights.approach.steps * DT) < 1e-9);
  Object.assign(state.enemies[0], { x: 0, y: 0 });
  assert.equal(canAdvanceApproach(state), false);
  const before = state.nightTime;
  step(state, DT);
  assert.ok(Math.abs(state.nightTime - before - DT) < 1e-9);
});

test('a tower in range or flying projectiles keep the normal combat tempo', () => {
  const state = createState(7, 'normal', 'citadel');
  const slot = state.slots.find(slot => slot.kind === 'build' && slot.regionId === 0);
  assert.ok(applyAction(state, { type: 'build', slot: slot.id, building: 'archer' }).ok);
  approachingShieldbearer(state);
  const enemy = state.enemies[0];
  Object.assign(enemy, { x: slot.x, y: slot.y });
  assert.equal(canAdvanceApproach(state), false);
  Object.assign(enemy, pointOnPath(state.paths[enemy.pathId], 0));
  assert.equal(canAdvanceApproach(state), true);
  state.projectiles.push({});
  assert.equal(canAdvanceApproach(state), false);
});

test('fast approach preserves the battle outcome and save continuity', () => {
  const state = approachingShieldbearer();
  const slow = deserialize(serialize(state));
  assert.ok(finishBattle(state));
  const original = CONFIG.nights.approach.steps;
  try {
    CONFIG.nights.approach.steps = 1;
    assert.ok(finishBattle(slow));
  } finally {
    CONFIG.nights.approach.steps = original;
  }
  assert.ok(state.time < slow.time);
  const outcome = ({ time, tick, nightReport, report, ...remaining }) => ({ ...remaining, report: { ...report, seconds: 0 } });
  assert.deepEqual(outcome(state), outcome(slow));
});
