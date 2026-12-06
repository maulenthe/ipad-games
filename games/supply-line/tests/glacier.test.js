import { test } from 'node:test';
import assert from 'node:assert/strict';
import { glacierFlow, ogivesOf, moraineOf, marginCrevasses } from '../src/winterview.js';
import { THEME } from '../src/theme.js';
import { getMap } from '../src/sim/map.js';

const G = THEME.winterArt.glacier;

test('B6.4: the glacier of map 13 flows from the north edge down into the valley', () => {
  const map = getMap('gletscher');
  assert.deepEqual(glacierFlow(map, map.slopes[0]), { along: 'y', dir: 1 });
  assert.deepEqual(glacierFlow({ rows: 26, cols: 40 }, [0, 20, 10, 3]), { along: 'x', dir: 1 });
  assert.deepEqual(glacierFlow({ rows: 26, cols: 40 }, [30, 20, 10, 3]), { along: 'x', dir: -1 });
});

test('B6.4: one flow arc per 1.2 tiles over the whole width, its middle 0.25 tiles downstream', () => {
  const map = getMap('gletscher');
  const [a, b, w, h] = map.slopes[0];
  const arcs = ogivesOf(map, map.slopes[0]);
  assert.equal(arcs.length, Math.ceil((h - G.ogive.step / 2) / G.ogive.step));
  for (const o of arcs) {
    assert.equal(o.x0, a);
    assert.equal(o.x1, a + w);
    assert.ok(o.y0 >= b && o.y0 <= b + h);
    // quadratic curve: the middle lies halfway to the control point
    assert.ok(Math.abs((o.y0 + 2 * o.cy + o.y1) / 4 - o.y0 - G.ogive.sag) < 1e-9);
  }
});

test('B6.4: moraine stones lie only in the band at the long sides; crevasses only in the 2 edge tiles', () => {
  const map = getMap('gletscher');
  const [a, b, w, h] = map.slopes[0];
  const stones = moraineOf(map, map.slopes[0]);
  assert.equal(stones.length, h * 2 * G.moraine.n);
  for (const p of stones) {
    assert.ok(p.x - a <= G.moraine.w + 1e-9 || a + w - p.x <= G.moraine.w + 1e-9, 'in the band');
    assert.ok(p.y >= b && p.y <= b + h);
    assert.ok(p.d >= G.moraine.dia[0] && p.d <= G.moraine.dia[1]);
  }
  const cracks = marginCrevasses(map, map.slopes[0]);
  assert.ok(cracks.length > 0 && cracks.length <= Math.floor(h / 2) * 2, 'at most one per 2 × 2 block and side');
  for (const pts of cracks) for (const [x] of pts) assert.ok(x - a <= 2 || a + w - x <= 2, 'only in the edge tiles');
});
