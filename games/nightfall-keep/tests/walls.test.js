// NK-102: every road through a wall gets a gate that shows the wall's stage and its damage (render-only layout).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { wallGates } from '../src/render-walls.js';
import { openAll } from './helpers.js';

const village = () => { const s = openAll(createState(1, 'normal', 'graupass')); s.gold = 9999; return s; };

test('a wall across a road has one gate where the road passes; its stage follows the wall', () => {
  const state = village();
  const { slots } = applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } });
  const road = state.slots.find(s => slots.includes(s.id) && s.pathId != null);
  const line = road.wallLine;
  const gates = () => wallGates(state, line);
  assert.equal(gates().length, 1);
  assert.deepEqual([gates()[0].x, gates()[0].y], [road.x, road.y], 'the gate stands on the road');
  assert.equal(gates()[0].stage, 'wood');
  assert.equal(gates()[0].damage, null);
  assert.ok(applyAction(state, { type: 'upgrade', slot: road.id, path: 'stone' }).ok);
  assert.equal(gates()[0].stage, 'stone');
  assert.ok(applyAction(state, { type: 'upgrade', slot: road.id, path: 'stone' }).ok);
  assert.equal(gates()[0].stage, 'fort');
});

test('the gate shows damage: smoke when hurt, broken open below a third', () => {
  const state = village();
  const { slots } = applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } });
  const road = state.slots.find(s => slots.includes(s.id) && s.pathId != null);
  road.building.hp = road.building.maxHp * 0.5;
  assert.equal(wallGates(state, road.wallLine)[0].damage, 'smoke');
  road.building.hp = road.building.maxHp * 0.2;
  assert.equal(wallGates(state, road.wallLine)[0].damage, 'fire');
});

test('a ring wall (no road) has no gate', () => {
  const state = village();
  applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 200, y: 120 } });
  const { slots: [ring] } = applyAction(state, { type: 'buildWallLine', start: { x: 200, y: -120 }, end: { x: 90, y: -210 } });
  assert.equal(state.slots[ring].pathId, null);
  assert.deepEqual(wallGates(state, state.slots[ring].wallLine), []);
});
