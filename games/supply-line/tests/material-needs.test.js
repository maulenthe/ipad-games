import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { missingMaterials } from '../src/sim/material-needs.js';

test('a stopped tower reports the ammunition it needs, not a merely low stock', () => {
  const tower = { type: 'crossbow', status: 'noAmmo', input: {} };
  assert.deepEqual(missingMaterials(tower), [CONFIG.buildings.crossbow.tower.ammo]);
  for (const status of ['ok', 'lowAmmo', 'offline']) {
    tower.status = status;
    assert.deepEqual(missingMaterials(tower), []);
  }
});

test('a stopped factory reports each actually missing recipe input', () => {
  const type = Object.keys(CONFIG.buildings).find(key => Object.keys(CONFIG.buildings[key].recipe?.in ?? {}).length > 0);
  const recipe = CONFIG.buildings[type].recipe.in;
  const input = Object.fromEntries(Object.entries(recipe).map(([good, count]) => [good, count]));
  const good = Object.keys(recipe)[0];
  const factory = { type, status: 'noInput', input, working: false };
  input[good] = 0;
  assert.deepEqual(missingMaterials(factory), [good]);
  factory.working = true;
  assert.deepEqual(missingMaterials(factory), []);
  factory.working = false;
  factory.status = 'outputFull';
  assert.deepEqual(missingMaterials(factory), []);
});
