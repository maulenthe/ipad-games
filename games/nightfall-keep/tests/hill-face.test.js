// NK-181: the face of a hill – contour strokes, light strokes, stones and a sheep trail (render-only geometry).
import test from 'node:test';
import assert from 'node:assert/strict';
import { THEME } from '../src/theme.js';
import { hillFace } from '../src/landscape.js';
import { hillGap, hillReach } from '../src/sim/terrain.js';

const HILLS = [[-150, -165, 100], [168, 212, 84], [-460, 330, 150], [40, 20, 24]];
// NK-185: everything stays inside the hill's ridge (the build rule's edge).
const inside = (h, x, y) => hillGap([h], x, y) < 0;

test('hill face: strokes and stones stay on the hill, stones on the shade foot', () => {
  HILLS.forEach((h, i) => {
    const f = hillFace(h, i + 1);
    assert.ok(f.hatch.length > 10, 'contour strokes');
    for (const s of [...f.hatch, ...f.lit]) {
      for (let k = 0; k < 6; k += 2) assert.ok(inside(h, s[k], s[k + 1]), `stroke point ${s[k]}, ${s[k + 1]} off hill ${h}`);
    }
    const [lo, hi] = THEME.hillFace.stones;
    assert.ok(f.stones.length >= lo && f.stones.length <= hi);
    for (const [x, y] of f.stones) {
      assert.ok(inside(h, x, y), 'stone on the hill');
      assert.ok(y > h[1], 'stone below the top (shade foot, away from the light)');
    }
  });
});

test('hill face: the sheep trail climbs from the foot to near the top; small hills have none', () => {
  HILLS.forEach((h, i) => {
    const { trail } = hillFace(h, i + 1);
    if (h[2] < THEME.hillFace.trailFrom) { assert.equal(trail.length, 0); return; }
    const [fx, fy] = trail[0]; const [tx, ty] = trail.at(-1);
    const foot = hillReach(h, Math.atan2(fy - h[1], fx - h[0]));
    assert.ok(fy > h[1] && Math.hypot(fx - h[0], fy - h[1]) > foot * 0.9, 'starts at the foot');
    assert.ok(ty < fy - foot * 0.5, 'climbs');
    assert.ok(Math.hypot(tx - h[0], ty - h[1]) < h[2] * 0.5, 'ends near the top');
    assert.ok(Math.abs(fx - h[0]) < h[2]);
  });
});

test('hill face: the same hill always looks the same', () => {
  assert.deepEqual(hillFace(HILLS[0], 1), hillFace(HILLS[0], 1));
  assert.notDeepEqual(hillFace(HILLS[0], 1), hillFace(HILLS[0], 2));
});

test('hill sheep: a flock grazes on a free hill trail, leaves when a building takes the spot, none on snow or rock hills', async () => {
  const { CONFIG } = await import('../src/config.js');
  const { createState } = await import('../src/sim/state.js');
  const { terrainOf } = await import('../src/sim/terrain.js');
  const { hillSheep } = await import('../src/village-animals.js');
  const state = createState(1, 'normal', 'graupass');
  const T = terrainOf(state);
  const flock = hillSheep(state, T);
  assert.ok(flock.length >= THEME.life.animals.perHill, 'at least one free hill');
  assert.equal(flock.length % THEME.life.animals.perHill, 0);
  const hill = flock[0].hill;
  const { trail } = hillFace(T.hills[hill], hill + 1);
  const [x, y] = trail.at(-1);
  for (const sh of flock.filter((s) => s.hill === hill)) assert.ok(Math.hypot(sh.px - x, sh.py - y) <= THEME.life.animals.spread);
  // A building on the grazing spot sends this flock away.
  const slot = state.slots.find((s) => !s.building) ?? { id: 999 };
  if (!state.slots.includes(slot)) state.slots.push(slot);
  Object.assign(slot, { x, y, building: { type: 'tower', level: 1 } });
  assert.ok(!hillSheep(state, T).some((s) => s.hill === hill), 'flock gone from a taken hill');
  for (const map of Object.keys(CONFIG.campaigns)) {
    const other = createState(1, 'normal', map);
    const OT = terrainOf(other);
    if (OT.look === 'alpine' || OT.look === 'winter') assert.equal(hillSheep(other, OT).length, 0, map);
  }
});

test('NK-184: the build preview says "the sheep leave" exactly where a building sends a hill flock away', async () => {
  const { createState } = await import('../src/sim/state.js');
  const { terrainOf } = await import('../src/sim/terrain.js');
  const { hillSheep, herdLeaves } = await import('../src/village-animals.js');
  const state = createState(1, 'normal', 'graupass');
  const T = terrainOf(state);
  const { hill, hx, hy } = hillSheep(state, T)[0];
  const reach = THEME.village.clearBuilding + THEME.life.animals.spread;
  assert.equal(herdLeaves(state, T, hx, hy), true);
  assert.equal(herdLeaves(state, T, hx + reach + 2, hy), false);
  // The sign tells the truth: a building just inside the reach takes the pasture, one just outside leaves it.
  const slot = { id: 999, x: hx + reach + 2, y: hy, building: { type: 'tower', level: 1 } };
  state.slots.push(slot);
  assert.ok(hillSheep(state, T).some((s) => s.hill === hill), 'flock stays beside a building outside the reach');
  slot.x = hx + reach - 2;
  assert.ok(!hillSheep(state, T).some((s) => s.hill === hill), 'flock leaves a building inside the reach');
});
