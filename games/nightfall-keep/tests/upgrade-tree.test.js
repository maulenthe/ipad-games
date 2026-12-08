// Upgrade tree: both paths with level 2 and 3, the right node is open, locks name their reason, deltas show before → after.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { upgradeTree } from '../src/sim/upgrade-tree.js';
import { place } from './helpers.js';

const statuses = (tree) => Object.fromEntries(tree.map(c => [c.path, c.nodes.map(n => n.status + (n.reason ? ':' + n.reason : ''))]));
const delta = (node, label) => node.delta.find(d => d.label === label);

test('upgrade tree: level 1 opens both paths, a choice opens level 3, the other path offers a refit', () => {
  const state = createState(42, 'normal', 'graupass');
  state.gold = 1000;
  const tower = place(state, 'archer', { x: -60, y: -120 });
  const { range } = CONFIG.buildings.archer;

  let tree = upgradeTree(state, tower.building);
  assert.deepEqual(tree.map(c => c.name), ['Langbogen', 'Ballista']);
  assert.deepEqual(statuses(tree), { longbow: ['buy', 'locked:Erst Stufe 2'], ballista: ['buy', 'locked:Erst Stufe 2'] });
  assert.deepEqual(delta(tree[0].nodes[0], 'Reichweite'), { label: 'Reichweite', from: range, to: 225 });
  assert.deepEqual(delta(tree[0].nodes[1], 'Reichweite'), { label: 'Reichweite', from: 225, to: 270 }, 'a locked step compares with the step before');
  assert.equal(tree[0].nodes[0].delta.at(-1).label, 'LP');
  assert.equal(tree[0].nodes[0].cost, 22);

  assert.ok(applyAction(state, { type: 'upgrade', slot: tower.id, path: 'longbow' }).ok);
  tree = upgradeTree(state, tower.building);
  assert.deepEqual(statuses(tree), { longbow: ['done', 'buy'], ballista: ['refit', 'locked:Erst umrüsten'] });
  assert.ok(tree[0].chosen && !tree[1].chosen);
  assert.ok(delta(tree[1].nodes[0], 'Reichweite'), 'refit compares the ballista with the longbow now');

  assert.ok(applyAction(state, { type: 'upgrade', slot: tower.id, path: 'longbow' }).ok);
  assert.deepEqual(statuses(upgradeTree(state, tower.building)), { longbow: ['done', 'done'], ballista: ['locked:Erst umrüsten', 'refit'] });

  tower.building.ruined = true;
  assert.deepEqual(statuses(upgradeTree(state, tower.building)).ballista, ['locked:Erst wiederaufbauen', 'locked:Erst wiederaufbauen']);
});

test('upgrade tree: every building shows two paths, percent values and troop values read as numbers', () => {
  const state = createState(42, 'normal', 'graupass');
  for (const type of Object.keys(CONFIG.buildings)) {
    const tree = upgradeTree(state, { type, level: 1, path: null, ruined: false });
    assert.equal(tree.length, 2, type);
    for (const column of tree) {
      assert.ok(column.name, type);
      for (const node of column.nodes) assert.ok(node.delta.length, `${type}/${column.path} ${node.level} changes something`);
    }
  }
  const guild = upgradeTree(state, { type: 'house', level: 1, path: null }).find(c => c.path === 'guild');
  assert.deepEqual(delta(guild.nodes[0], 'Rabatt %'), { label: 'Rabatt %', from: 0, to: 15 });
  const spears = upgradeTree(state, { type: 'barracks', level: 1, path: null }).find(c => c.path === 'spears');
  assert.deepEqual(delta(spears.nodes[0], 'Truppen-Schaden'), { label: 'Truppen-Schaden', from: CONFIG.troops.damage, to: 19 });
});
