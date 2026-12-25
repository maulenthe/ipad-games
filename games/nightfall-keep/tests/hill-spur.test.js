// NK-185: hills are ridges; their crest runs out to the spur by the road.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { distToPolyline } from '../src/sim/terrain.js';

const roadGap = (T, x, y) => Math.min(...T.roads.map(({ pts }) => distToPolyline(pts, x, y)));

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
