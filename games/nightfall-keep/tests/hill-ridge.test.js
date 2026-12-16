// NK-185 (3.0 Punkt 2/6): hills are long ridges with a shoulder, not discs; the build rule, the tower bonus and the
// picture share the same edge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { groundAt, hillGap, hillReach, siteBonus, terrainOf } from '../src/sim/terrain.js';
import { hillOutline } from '../src/landscape.js';

const TAU = Math.PI * 2;
const hills = Object.values(CONFIG.campaigns).flatMap((c) => c.terrain?.hills ?? []);
const ring = (h) => Array.from({ length: 72 }, (_, i) => hillReach(h, i / 72 * TAU));

test('hill ridge: clearly longer than wide, its spur reaches the old circle towards the nearest road', () => {
  const L = CONFIG.map.hillLobes;
  let maps = 0;
  for (const { terrain } of Object.values(CONFIG.campaigns)) {
    if (!terrain?.hills) continue;
    maps++;
    const roadPts = terrain.roads.flatMap(({ pts }) => {
      const out = [];
      for (let i = 1; i < pts.length; i++) for (let u = 0; u <= 1; u += 0.02) out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u]);
      return out;
    });
    for (const h of terrain.hills) {
      const reach = ring(h);
      for (const d of reach) assert.ok(d <= h[2] * L.grow + 1e-9 && d >= h[2] * L.grow * (1 - L.depth) - 1e-9, `${h} ${d}`);
      assert.ok(Math.max(...reach) / Math.min(...reach) > 1.25, `hill ${h} still looks like a disc`);
      const area = reach.reduce((s, d) => s + d * d, 0) / reach.length / h[2] ** 2; // hill area ÷ old circle area
      assert.ok(area > 0.7 && area < 1, `hill ${h}: area ${area.toFixed(2)} × the circle`);
      // The spur: towards the nearest road the hill reaches at least as far as the old circle (tower spots by the road stay).
      const [rx, ry] = roadPts.reduce((b, p) => (Math.hypot(p[0] - h[0], p[1] - h[1]) < Math.hypot(b[0] - h[0], b[1] - h[1]) ? p : b));
      assert.ok(hillReach(h, Math.atan2(ry - h[1], rx - h[0])) >= h[2] * 0.98, `hill ${h}: spur towards the road`);
    }
  }
  assert.ok(maps >= 10);
  // Each hill has its own direction: the longest ray does not point the same way on every hill.
  const longest = new Set(hills.map((h) => { const r = ring(h); return r.indexOf(Math.max(...r)) % 36; }));
  assert.ok(longest.size >= 6, 'ridges point in different directions');
});

test('hill ridge: ground and tower bonus follow the ridge, not the circle', () => {
  const state = createState(1, 'normal', 'summit');
  const T = terrainOf(state);
  const h = T.hills.find((c) => Math.hypot(c[0], c[1]) < 400) ?? T.hills[0];
  let a = 0;
  for (let i = 0; i < 144; i++) if (hillReach(h, i / 144 * TAU) < hillReach(h, a)) a = i / 144 * TAU;
  const at = (d) => [h[0] + Math.cos(a) * d, h[1] + Math.sin(a) * d];
  const [ox, oy] = at(hillReach(h, a) + 8); // inside the old circle, beside the ridge
  const [ix, iy] = at(hillReach(h, a) * 0.6);
  assert.notEqual(groundAt(T, ox, oy), 'hill');
  assert.ok(hillGap([h], ox, oy) > 0);
  assert.equal(groundAt(T, ix, iy), 'hill');
  assert.ok(hillGap([h], ix, iy) < 0);
  assert.equal(siteBonus(T, 'archer', ix, iy).active, true);
  assert.equal(siteBonus(T, 'archer', ox, oy).active, false);
});

test('hill ridge: the picture outline runs along the same edge', () => {
  const h = hills[0];
  const pts = [];
  const c = { beginPath() {}, closePath() {}, moveTo(x, y) { pts.push([x, y]); }, quadraticCurveTo(cx, cy, x, y) { pts.push([x, y]); } };
  hillOutline(c, h);
  assert.ok(pts.length > 30);
  // Midpoints of a smoothed outline sit close to the true edge, never past its longest reach.
  for (const [x, y] of pts) {
    const d = Math.hypot(x - h[0], y - h[1]);
    const e = hillReach(h, Math.atan2(y - h[1], x - h[0]));
    assert.ok(d <= h[2] * CONFIG.map.hillLobes.grow + 1e-6 && Math.abs(d - e) < h[2] * 0.08, `${d} vs ${e}`);
  }
});
