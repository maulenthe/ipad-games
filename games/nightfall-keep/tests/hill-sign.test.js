// NK-141 (QA 14.12.): a free hill in reach shows the tower's range bonus until a tower stands on it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { freeHills, terrainOf, buildRadius } from '../src/sim/terrain.js';
import { place } from './helpers.js';

test('free hills: only hills in reach, and a tower on a hill takes its sign away', () => {
  const state = createState(1, 'normal', 'summit');
  state.gold = 9999;
  const T = terrainOf(state);
  const before = freeHills(state);
  assert.ok(before.length > 0, 'the summit has free hills in reach');
  for (const [x, y, r] of before) assert.ok(Math.hypot(x, y) - r < buildRadius(state));
  const far = T.hills.filter(([x, y, r]) => Math.hypot(x, y) - r >= buildRadius(state));
  for (const h of far) assert.ok(!before.includes(h), 'a hill out of reach has no sign');
  const [hx, hy, hr] = before[0];
  const tower = place(state, 'archer', { x: hx, y: hy });
  assert.ok(tower && Math.hypot(tower.x - hx, tower.y - hy) < hr, 'the tower stands on the hill');
  assert.equal(freeHills(state).length, before.length - 1);
  assert.ok(!freeHills(state).some(([x, y]) => x === hx && y === hy));
});

test('NK-142 (QA 14.12.): Klippenwacht – the Klippenkopf at the cliff is a free hill, and its tower reaches the Dünenweg', async () => {
  const { coastProfile, at } = await import('../src/coast.js');
  const { distToPolyline, terrainBonus } = await import('../src/sim/terrain.js');
  const { CONFIG } = await import('../src/config.js');
  const state = createState(1, 'normal', 'cliff');
  state.gold = 9999;
  const T = terrainOf(state);
  const lipGap = ([x, y, r]) => Math.min(...coastProfile(T.river).points.map((p) => Math.hypot(...at(p, p.lip).map((v, i) => v - [x, y][i])))) - r;
  const cliffHill = freeHills(state).find((h) => lipGap(h) < 40);
  assert.ok(cliffHill, 'a free hill in reach stands at the cliff edge');
  const dunes = T.roads.find((r) => r.name === 'Dünenweg');
  assert.ok(Math.min(...dunes.pts.slice(0, -1).map(([x]) => x)) > 150, 'the Dünenweg runs along the cliff side of the village');
  const tower = place(state, 'archer', { x: cliffHill[0], y: cliffHill[1] });
  assert.ok(tower && Math.hypot(tower.x - cliffHill[0], tower.y - cliffHill[1]) < cliffHill[2], 'a tower fits on the Klippenkopf');
  assert.equal(terrainBonus(state, tower, 'range'), T.hillRange);
  assert.ok(distToPolyline(dunes.pts, tower.x, tower.y) < CONFIG.buildings.archer.range + T.hillRange, 'it covers the Dünenweg');
});
