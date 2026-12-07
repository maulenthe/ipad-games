import test from 'node:test';
import assert from 'node:assert/strict';
import { treeDecor } from '../src/tree-decor.js';
import { THEME } from '../src/theme.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';

const [north, south] = THEME.treeDecor.groups.map(([[x, y]]) => ({ x, y }));
const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('occupied tutorial sites move both groves and ruins keep their silhouettes clear', () => {
  const state = createState(7, 'normal', 'short');
  const before = treeDecor(state.regions, state.slots);
  assert.deepEqual(before.slice(0, 2), [north, south]);

  const sites = [north, south].map(point =>
    state.slots.find(slot => slot.regionId === 0 && slot.kind === 'build' && near(slot, point) < 35));
  for (const [index, type] of ['archer', 'house'].entries()) {
    assert.ok(applyAction(state, { type: 'build', building: type, slot: sites[index].id }).ok);
  }
  const after = treeDecor(state.regions, state.slots);
  assert.equal(after.length, before.length);
  for (const site of sites) {
    assert.ok(after.every(point => near(point, site) >= THEME.treeDecor.buildingClearance));
  }

  sites[0].building.ruined = true;
  assert.deepEqual(treeDecor(state.regions, state.slots), after);
});

test('a move or demolition restores trees to the original free space', () => {
  const state = createState(7);
  state.gold = 300;
  const slot = state.slots.find(entry => entry.kind === 'build' && near(entry, north) < 35);
  assert.ok(applyAction(state, { type: 'build', building: 'house', slot: slot.id }).ok);
  assert.notDeepEqual(treeDecor(state.regions, state.slots)[0], north);

  const action = { type: 'relocate', slot: slot.id, x: 125, y: 59 };
  assert.ok(applyAction(state, action).ok);
  const moved = treeDecor(state.regions, state.slots);
  assert.deepEqual(moved[0], north);
  assert.notDeepEqual(moved[1], south);

  assert.ok(applyAction(state, { type: 'demolish', slot: slot.id }).ok);
  assert.deepEqual(treeDecor(state.regions, state.slots).slice(0, 2), [north, south]);
});

test('groves give way entirely when every candidate is occupied by a building or a resource field', () => {
  const [group] = THEME.treeDecor.groups;
  const slots = group.map(([x, y], index) => ({ x, y, kind: index === 0 ? 'feature' : 'build', building: index === 0 ? null : {} }));
  assert.deepEqual(treeDecor([{ x: 0, y: 0 }], slots), [south]);
});
