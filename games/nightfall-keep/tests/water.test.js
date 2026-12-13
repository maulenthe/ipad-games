// NK-110: the water moves (render-only layout of the flow streaks, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { terrainOf, distToPolyline } from '../src/sim/terrain.js';
import { riverCurve, flowMarks, markAt } from '../src/water.js';
import { THEME } from '../src/theme.js';

const W = THEME.water;

test('the flow follows the painted river curve and starts and ends at its ends', () => {
  const pts = [[0, 0], [100, 0], [100, 100]];
  const c = riverCurve(pts, 8);
  assert.deepEqual(c[0].slice(0, 2), [0, 0]);
  assert.deepEqual(c[c.length - 1].slice(0, 2), [100, 100]);
  for (let i = 1; i < c.length; i++) assert.ok(Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]) <= 12, 'points about step apart');
  for (const [, , nx, ny] of c) assert.ok(Math.abs(Math.hypot(nx, ny) - 1) < 1e-9, 'unit normal');
});

test('on every map the streaks stay on the water and never run over a bridge', () => {
  for (const id of Object.keys(CONFIG.campaigns)) {
    const s = createState(1, 'normal', id);
    const T = terrainOf(s);
    const { river } = T;
    const c = riverCurve(river.pts, W.step);
    const marks = flowMarks(river, s.paths.map((p) => p.pts));
    assert.ok(marks.length > 10, `${id}: the water has streaks`);
    const painted = c.map(([x, y]) => [x, y]); // the river as the landscape paints it (smooth curve)
    const roads = s.paths.map((p) => p.pts.map((q) => [q.x, q.y]));
    for (const m of marks) {
      for (const now of [0, 0.7, 1.9, 3.3]) {
        const { i, side, len } = markAt(m, now);
        assert.ok(i < c.length && len >= 0 && len <= W.dash * m.size + 1e-9);
        const [x, y, nx, ny] = c[i];
        const px = x + nx * side; const py = y + ny * side;
        assert.ok(distToPolyline(painted, px, py) < river.width / 2, `${id}: on the water`);
        if (!river.sea) for (const r of roads) assert.ok(distToPolyline(r, x, y) > (river.bridgeWidth || 0) / 2, `${id}: not under a bridge`);
      }
    }
  }
});

test('a streak grows from nothing and fades to nothing, so it never pops', () => {
  const m = { i: 0, side: 0, rate: 1, seed: 0 };
  assert.ok(markAt(m, 0).len < 1e-9);
  assert.ok(Math.abs(markAt(m, 0.5).len - W.dash) < 1e-9);
  assert.ok(markAt(m, 0.999).len < 0.1);
});
