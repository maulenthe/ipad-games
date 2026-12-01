// Lesbarkeit 2026-12-01 (own play test, Kohlental): resource fields of chains the campaign map never offers are
// plain ground – buildable, drawn as ground, not in the campaign picture. In free play every field stays.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { terrainUnused } from '../src/sim/tech.js';
import { checkPlacement } from '../src/sim/buildings.js';
import { mapPlan, PLAN } from '../src/mapplan.js';
import { getMap, TERRAIN } from '../src/sim/map.js';

const count = (plan, kind) => plan.cells.reduce((n, k) => n + (k === kind ? 1 : 0), 0);

test('Kohlental campaign: ore, coal, oil and copper are unused, wood is used', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  for (const name of ['ore', 'coal', 'oil', 'copper']) assert.equal(terrainUnused(s, name), true, name);
  assert.equal(terrainUnused(s, 'forest'), false);
  assert.equal(terrainUnused(s, 'ground'), false);
  const free = createState(1, 'kohlental', 'normal', 'classic');
  for (const name of ['ore', 'coal', 'oil', 'copper']) assert.equal(terrainUnused(free, name), false, `free play: ${name}`);
});

test('Maps with chain B from the start keep their ore and coal', () => {
  for (const id of ['kupferschlucht', 'rostfluss', 'eisenkessel']) {
    const s = createState(1, id, 'normal', 'campaign');
    for (const name of ['ore', 'coal']) assert.equal(terrainUnused(s, name), false, `${id}: ${name}`);
  }
});

test('An unused field is ground for placement, a used field is not', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(getMap('kohlental').terrainAt(18, 15), TERRAIN.ore);
  // The terrain check passes; only the network is missing (checked after the terrain).
  assert.match(checkPlacement(s, 'crossbow', 18, 15).reason, /Außerhalb des Netzes/);
  const free = createState(1, 'kohlental', 'normal', 'classic');
  assert.match(checkPlacement(free, 'crossbow', 18, 15).reason, /Rohstofffeld/, 'free play: ore is a field');
  assert.match(checkPlacement(s, 'crossbow', 12, 8).reason, /Rohstofffeld/, 'wood stays a field');
});

test('Campaign pictures show only fields the map uses', () => {
  assert.equal(count(mapPlan('kohlental'), PLAN.field), 0, 'Kohlental: only wood');
  assert.ok(count(mapPlan('kohlental'), PLAN.forest) > 0);
  assert.ok(count(mapPlan('kupferschlucht'), PLAN.field) > 0, 'Kupferschlucht: copper and coal');
});
