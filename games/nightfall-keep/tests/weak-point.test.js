// The mage tower's sight: by day it marks the attacked road with the thinnest defence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { planNight } from '../src/sim/waves.js';
import { pointOnPath } from '../src/sim/map.js';
import { weakPoint, unguardedRoads, gatesUnderAttack, campThreat } from '../src/sim/weak-point.js';
import { applyAction } from '../src/sim/actions.js';
import { openAll } from './helpers.js';
import { place } from './helpers.js';

// Graupass night 4 attacks two roads.
function twoRoads() {
  const state = createState(1, 'normal', 'graupass');
  state.night = 4;
  state.gold = 2000;
  state.wave = planNight(state, 4);
  assert.equal(state.wave.attacks.length, 2);
  return state;
}

/** A tower beside a road, 150 units before the keep. */
function guard(state, type, pathId) {
  const path = state.paths[pathId];
  const p = pointOnPath(path, path.length - 150);
  return place(state, type, { x: p.x - p.uy * 50, y: p.y + p.ux * 50 });
}

test('without a mage tower the weakest point stays hidden', () => {
  const state = twoRoads();
  assert.equal(weakPoint(state), null);
});

test('the mage tower names the road with fewer towers, with its threat and damage per second', () => {
  const state = twoRoads();
  const [a, b] = state.wave.attacks.map(({ pathId }) => pathId);
  for (let i = 0; i < 3; i++) assert.ok(guard(state, 'archer', a));
  assert.ok(guard(state, 'mage', a));
  const weak = weakPoint(state);
  assert.equal(weak.pathId, b);
  assert.ok(weak.threat > 0 && weak.seconds > 0);
  // Defend the other road better: the weak point moves.
  for (let i = 0; i < 6; i++) guard(state, 'archer', b);
  assert.equal(weakPoint(state).pathId, a);
});

test('a ruined mage tower shows nothing', () => {
  const state = twoRoads();
  const mage = guard(state, 'mage', state.wave.attacks[0].pathId);
  mage.building.ruined = true;
  assert.equal(weakPoint(state), null);
});

test('before the night every attacked road that nothing damages is named, a bare wall included', () => {
  const state = twoRoads();
  const [a, b] = state.wave.attacks.map(({ pathId }) => pathId);
  assert.deepEqual(unguardedRoads(state).map(({ pathId }) => pathId), [a, b]);
  const [first] = unguardedRoads(state);
  assert.equal(first.name, state.paths[a].name);
  assert.equal(first.walled, false);
  assert.ok(first.enemies > 0);
  assert.ok(guard(state, 'archer', a));
  assert.deepEqual(unguardedRoads(state).map(({ pathId }) => pathId), [b]);
  // A palisade only holds the enemies up: the road stays on the list, now as walled.
  const path = state.paths[b];
  const wall = place(state, 'palisade', pointOnPath(path, path.length - 200));
  assert.equal(wall?.pathId, b);
  assert.deepEqual(unguardedRoads(state).map(({ pathId, walled }) => [pathId, walled]), [[b, true]]);
  wall.building.ruined = true;
  assert.equal(unguardedRoads(state)[0].walled, false);
  // A fire trap damages the enemies on the road: it counts as defence.
  assert.ok(place(state, 'fireTrap', pointOnPath(path, path.length - 260)));
  assert.deepEqual(unguardedRoads(state), []);
});

test('QA 13.12.: a hurt gate under attack shows its LP; a whole gate or one nobody hits shows nothing', () => {
  const state = openAll(createState(1, 'normal', 'graupass'));
  state.gold = 9999;
  const { slots } = applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } });
  const gate = state.slots.find(s => slots.includes(s.id) && s.pathId != null);
  const b = gate.building;
  const enemy = { type: 'raider', target: { kind: 'slot', id: gate.id } };
  state.enemies.push(enemy);
  assert.deepEqual(gatesUnderAttack(state), [], 'a whole gate needs no number');
  b.hp = b.maxHp * 0.4 + 0.3;
  assert.deepEqual(gatesUnderAttack(state), [{ id: gate.id, x: gate.x, y: gate.y, hp: Math.ceil(b.hp), attackers: 1 }]);
  enemy.target = { kind: 'castle' };
  assert.deepEqual(gatesUnderAttack(state), [], 'nobody at the gate: no number');
  enemy.target = { kind: 'slot', id: gate.id };
  b.ruined = true;
  assert.deepEqual(gatesUnderAttack(state), [], 'a broken gate shows its ruin, not a number');
});

// QA 13.12.: the camps smoke by day, the heaviest attack the most.
test('camp smoke: the heaviest attack has share 1 and is the main force', () => {
  const state = twoRoads();
  const [a, b] = state.wave.attacks.map(({ pathId }) => pathId);
  state.firstAttack = {};
  state.wave.attacks = [{ pathId: a, counts: { raider: 4 } }, { pathId: b, counts: { raider: 2, ogre: 1 } }];
  const [ta, tb] = campThreat(state);
  assert.equal(tb.share, 1);
  assert.ok(tb.main && !ta.main);
  assert.ok(ta.share > 0 && ta.share < 1);
  assert.equal(ta.pathId, a);
  // QA 14.12.: the main force names how much heavier it is than the next camp.
  assert.equal(tb.than, a);
  assert.equal(tb.ratio, Math.round(tb.share / ta.share * 10) / 10);
  assert.ok(tb.ratio > 1 && ta.ratio === undefined);
});

test('camp smoke: with three camps the main force compares itself with the strongest other one', () => {
  const state = createState(1, 'normal', 'short');
  state.night = 4;
  const ids = state.paths.map(p => p.id);
  assert.ok(ids.length >= 3);
  state.firstAttack = {};
  state.wave.attacks = [{ pathId: ids[0], counts: { raider: 2 } }, { pathId: ids[1], counts: { raider: 12 } }, { pathId: ids[2], counts: { raider: 4 } }];
  const main = campThreat(state).find(t => t.main);
  assert.equal(main.pathId, ids[1]);
  assert.equal(main.than, ids[2]);
  assert.equal(main.ratio, 3);
});

test('camp smoke: no main force when two attacks are about as strong, or only one comes', () => {
  const state = twoRoads();
  const [a, b] = state.wave.attacks.map(({ pathId }) => pathId);
  state.firstAttack = {};
  state.wave.attacks = [{ pathId: a, counts: { raider: 5 } }, { pathId: b, counts: { raider: 4 } }];
  assert.ok(campThreat(state).every(t => !t.main));
  state.wave.attacks = [{ pathId: a, counts: { raider: 5 } }];
  assert.deepEqual(campThreat(state), [{ pathId: a, share: 1, main: false }]);
});

test('camp smoke: a vanguard weighs less, it only plunders', () => {
  const state = twoRoads();
  const [a, b] = state.wave.attacks.map(({ pathId }) => pathId);
  state.wave.attacks = [{ pathId: a, counts: { raider: 4 } }, { pathId: b, counts: { raider: 4 } }];
  state.firstAttack = { [a]: 1 };
  const before = campThreat(state);
  state.firstAttack = { [a]: 1, [b]: state.night };
  const vanguardOn = (id) => campThreat(state).find(t => t.pathId === id);
  assert.equal(before.every(t => t.share === 1), true);
  assert.equal(vanguardOn(b).share, 0.5);
  assert.equal(vanguardOn(a).share, 1);
});
