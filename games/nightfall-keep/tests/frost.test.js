// NK-145: Frostmark's own face – snow cover, wolf tracks and the frozen brook (render-only, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { distToPolyline, forestReach, groundAt, terrainOf } from '../src/sim/terrain.js';
import { THEME } from '../src/theme.js';
import { CONFIG } from '../src/config.js';
import { frostOutside, frostSpots } from '../src/frost.js';
import { flowMarks } from '../src/water.js';

const state = createState(1, 'normal', 'frost');
const T = terrainOf(state);
const roads = T.roads.map((r) => r.pts);

test('frost: drifts lie on open snow, never on a road or the brook', () => {
  const { drifts } = frostSpots(T, roads, T.buildRadius * 2.4);
  assert.ok(drifts.length >= 6);
  for (const [x, y] of drifts) {
    assert.equal(groundAt(T, x, y), 'meadow');
    assert.ok(roads.every((road) => distToPolyline(road, x, y) >= THEME.frost.clearRoad), `${x},${y}`);
  }
});

// Art 14.12.: drifts only in the lee of forest, hills and keep, at most 12 in one picture, unequal sizes and gaps.
test('frost: drifts lie in the lee of an obstacle, few per picture, never in a regular pattern', () => {
  const F = THEME.frost;
  const { drifts } = frostSpots(T, roads, T.buildRadius * 2.4);
  const wind = Math.atan2(F.wind[1], F.wind[0]);
  const obstacles = [[0, 0, F.keepLee], ...T.hills, ...T.forests.map((f) => [f[0], f[1], forestReach(f, wind)])];
  for (const [x, y, s] of drifts) {
    const lee = obstacles.some(([ox, oy, r]) => {
      const dx = x - ox; const dy = y - oy;
      const behind = dx * F.wind[0] + dy * F.wind[1];
      return behind > r && Math.hypot(dx, dy) < r + F.leeGap + s * 1.5 + F.leeSpread * r;
    });
    assert.ok(lee, `drift ${x},${y} has no obstacle upwind`);
  }
  const [w, h] = F.cell;
  for (let x0 = -1400; x0 <= 1400; x0 += 60) {
    for (let y0 = -1000; y0 <= 1000; y0 += 60) {
      const seen = drifts.filter(([x, y]) => x >= x0 && x < x0 + w && y >= y0 && y < y0 + h).length;
      assert.ok(seen <= 12, `${seen} drifts in view at ${x0},${y0}`);
    }
  }
  const sizes = drifts.map((d) => d[2]);
  assert.ok(Math.max(...sizes) / Math.min(...sizes) > 1.5);
  const gaps = drifts.map(([x, y], i) => Math.min(...drifts.filter((_, j) => j !== i).map(([u, v]) => Math.hypot(u - x, v - y))));
  assert.ok(Math.max(...gaps) / Math.min(...gaps) > 1.5);
});

// Art 14.12.: a snow hill has a lit and a blue shade side and is darker on the whole than the open snow.
test('frost: snow hill colours – lit side below the brightest snow, blue shade, darker than the meadow on average', () => {
  const W = THEME.looks.winter;
  const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255); };
  const [lit, shade, meadow, bright] = [W.snowLit[0], W.snowShade[0], W.meadow[0], W.snowBright[0]];
  assert.ok(lum(lit) < lum(bright));
  assert.ok((lum(lit) + lum(meadow) + lum(shade)) / 3 < lum(meadow));
  const n = parseInt(shade.slice(1), 16);
  assert.ok((n & 255) > n >> 16, 'shade is blue');
  assert.ok(lum(lit) / lum(shade) > 1.2);
});

test('frost: wolf tracks run only beyond the largest village ground', () => {
  const { tracks } = frostSpots(T, roads, T.buildRadius * 2.4);
  assert.ok(tracks.length >= 3);
  for (const line of tracks) for (const [x, y] of line) assert.ok(Math.hypot(x, y) > frostOutside(T));
});

test('frost: the moving streaks stay in the open channel of the frozen brook', () => {
  const open = T.river.width * THEME.frost.channel / 2;
  const marks = flowMarks(T.river, state.paths.map((p) => p.pts));
  assert.ok(marks.length > 10);
  for (const m of marks) assert.ok(Math.abs(m.side * THEME.frost.channel) <= open);
});

test('NK-150: from night 10 the ice carries – the Eispfad crosses the frozen brook without a bridge, the other roads keep theirs', async () => {
  const { iceRoad, roadCrossings } = await import('../src/sim/terrain.js');
  const late = state.paths.filter((p) => p.opens > 1);
  assert.equal(late.length, 1);
  assert.equal(late[0].name, 'Eispfad');
  assert.ok(iceRoad(T, late[0]), 'the late road walks on the ice');
  assert.equal(roadCrossings(T.river.pts, [late[0].pts.map((q) => [q.x, q.y])]).length, 1, 'it crosses the brook once');
  // The Eisweg is open from night 1 and keeps its bridge; no other map has an ice road.
  assert.ok(state.paths.filter((p) => p.opens === 1).every((p) => !iceRoad(T, p)));
  for (const id of CONFIG.campaignOrder.filter((m) => m !== 'frost')) {
    const s = createState(1, 'normal', id);
    assert.ok(s.paths.every((p) => !iceRoad(CONFIG.campaigns[id].terrain, p)), id);
  }
});
