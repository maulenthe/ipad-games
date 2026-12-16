// QA 16.12. (Hügel als Höhenzüge 6/10): the hill sign stands at the tip of the spur by the road – the best tower spot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { distToPolyline, freeHills, groundAt, siteBonus, terrainOf } from '../src/sim/terrain.js';
import { inspectSite, spurSpot } from '../src/sim/placement.js';

const roadGap = (T, x, y) => Math.min(...T.roads.map(({ pts }) => distToPolyline(pts, x, y)));

test('hill spur: the sign spot is a free tower spot on the hill, nearer the road than the hill centre', () => {
  let spots = 0;
  for (const map of Object.keys(CONFIG.campaigns)) {
    const state = createState(1, 'normal', map);
    const T = terrainOf(state);
    if (!T?.hills) continue;
    for (const h of freeHills(state)) {
      const spot = spurSpot(state, h);
      if (!spot) continue;
      spots++;
      assert.equal(groundAt(T, spot.x, spot.y), 'hill', `${map} ${h}`);
      assert.ok(inspectSite(state, 'archer', spot.x, spot.y).site, `${map} ${h}: spot is buildable`);
      assert.equal(siteBonus(T, 'archer', spot.x, spot.y).active, true, `${map} ${h}: range bonus there`);
      assert.ok(roadGap(T, spot.x, spot.y) < roadGap(T, h[0], h[1]) - h[2] * 0.3, `${map} ${h}: spot lies towards the road`);
    }
  }
  assert.ok(spots >= 28, `only ${spots} hill signs on a spur`);
});

test('hill spur: a building on the spot moves the sign inwards or removes it', () => {
  const state = createState(1, 'normal', 'short');
  const h = freeHills(state).find((c) => spurSpot(state, c));
  assert.ok(h, 'Kronland has a free hill with a spur');
  const first = spurSpot(state, h);
  state.slots.push({ id: 999, x: first.x, y: first.y, building: { type: 'farm', level: 1 } });
  const next = spurSpot(state, h);
  assert.ok(!next || Math.hypot(next.x - first.x, next.y - first.y) >= CONFIG.placement.spacing - 1);
});

test('hill crest: runs on the hill from its back to the spur tip by the road', async () => {
  const { hillCrest } = await import('../src/landscape.js');
  let n = 0;
  for (const { terrain } of Object.values(CONFIG.campaigns)) {
    for (const [i, h] of (terrain?.hills ?? []).entries()) {
      const pts = hillCrest(h, i);
      const T = { ...terrain, river: terrain.river ?? { pts: [[1e5, 1e5], [1e5 + 1, 1e5]], width: 1 } };
      for (const [x, y] of pts) assert.ok(Math.hypot(x - h[0], y - h[1]) < h[2] * CONFIG.map.hillLobes.grow, `${h}: crest on the hill`);
      const [sx, sy] = pts[0]; const [ex, ey] = pts.at(-1);
      assert.ok(roadGap(T, ex, ey) < roadGap(T, sx, sy), `${h}: crest ends towards the road`);
      n++;
    }
  }
  assert.ok(n >= 30);
});
