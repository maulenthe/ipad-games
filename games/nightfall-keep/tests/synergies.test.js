import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction, conquestInfo } from '../src/sim/actions.js';
import { morningIncome, startNight } from '../src/sim/day.js';
import { createState, step } from '../src/sim/state.js';
import { placementLinks, synergyBonus } from '../src/sim/synergies.js';
import { DT } from './helpers.js';

function realm(mode = 'short') {
  const state = createState(7, 'normal', mode);
  state.gold = 1_000;
  return state;
}

function build(state, slot, building) {
  assert.ok(applyAction(state, { type: 'build', slot, building }).ok);
  return state.slots[slot];
}

function enemyAt(state, target, x, y, cd = 0) {
  startNight(state);
  state.wave.next = state.wave.queue.length;
  state.enemies.push({ id: state.nextId++, type: 'raider', pathId: state.wave.attacks[0].pathId,
    target, x, y, d: 25, hp: 500, maxHp: 500, cd, hit: 0 });
}

test('an adjacent healthy farm increases house income once and moving or demolishing it removes the bonus', () => {
  const state = realm();
  const house = build(state, 1, 'house');
  const base = morningIncome(state);
  const farmSlot = state.slots[6];
  const [projected] = placementLinks(state, 'farm', farmSlot);
  assert.equal(projected.partner, house);
  assert.equal(projected.beneficiary, 'house');
  build(state, 6, 'farm');
  assert.equal(morningIncome(state), base + CONFIG.synergies.bonuses.house.amount);
  assert.equal(placementLinks(state, 'farm', state.slots[4], farmSlot.id).length, 0);
  const distant = state.slots[4];
  assert.ok(applyAction(state, { type: 'relocate', slot: farmSlot.id, x: distant.x, y: distant.y }).ok);
  assert.equal(morningIncome(state), base);
  assert.ok(applyAction(state, { type: 'demolish', slot: farmSlot.id }).ok);
  assert.equal(morningIncome(state), base);
});

test('an archer near a palisade can fire beyond the usual range', () => {
  const shots = (palisade, mode = 'short') => {
    const state = realm(mode);
    const tower = build(state, 0, 'archer');
    if (palisade) build(state, 8, 'palisade');
    const range = CONFIG.buildings.archer.range;
    const extra = CONFIG.synergies.bonuses.archer.amount;
    assert.equal(synergyBonus(state, tower, 'range'), palisade && mode === 'short' ? extra : 0);
    enemyAt(state, { kind: 'castle' }, tower.x + range + extra / 2, tower.y, 50);
    step(state, DT);
    return state.projectiles.some((p) => p.x >= tower.x);
  };
  assert.equal(shots(false), false);
  assert.equal(shots(true), true);
  assert.equal(shots(true, 'classic'), false);
});

test('a barracks protects a nearby palisade during actual combat', () => {
  const damage = (supported) => {
    const state = realm();
    const wall = build(state, 8, 'palisade');
    if (supported) build(state, 5, 'barracks');
    const before = wall.building.hp;
    enemyAt(state, { kind: 'slot', id: wall.id }, wall.x, wall.y);
    step(state, DT);
    return before - wall.building.hp;
  };
  const base = CONFIG.enemies.raider.damage;
  assert.equal(damage(false), base);
  assert.ok(Math.abs(damage(true) - base * (1 - CONFIG.synergies.bonuses.palisade.amount)) < 1e-9);
});

test('the region preview reflects marked building sites and actual changed attack directions', () => {
  const state = realm();
  build(state, 0, 'barracks');
  const region = state.regions[1];
  const info = conquestInfo(state, region);
  const frontier = state.paths.length;
  assert.equal(info.slots, state.slots.filter((s) => s.regionId === region.id && s.kind === 'build').length);
  assert.ok(applyAction(state, { type: 'conquer', region: region.id }).ok);
  assert.equal(state.paths.length, frontier + info.newFronts);
});
