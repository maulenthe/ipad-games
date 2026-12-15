// D3 Leistung (boardview.js): the table only where the board leaves it visible, the board layer only as a ring
// around the opaque terrain. Pure geometry with a recording context.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawTable, drawBoardRing, BOARD_MARGIN } from '../src/boardview.js';
import { THEME } from '../src/theme.js';

const T = 48;
const map = { cols: 40, rows: 26 };
const W = map.cols * T;
const H = map.rows * T;

function recorder() {
  const calls = [];
  const ctx = new Proxy({ calls }, {
    get(target, key) {
      if (key in target) return target[key];
      return (...args) => calls.push([key, ...args]);
    },
    set() { return true; },
  });
  return ctx;
}

const cam = (x, y, zoom) => ({ x, y, zoom, viewW: 1180, viewH: 820 });
const noCamera = () => {};

test('a view inside the board edge draws no table', () => {
  const ctx = recorder();
  drawTable(ctx, cam(W / 2, H / 2, 1), T, 2, noCamera, map);
  assert.equal(ctx.calls.filter(([k]) => k === 'fillRect' || k === 'stroke').length, 0);
});

test('a view over the board edge draws the table around the board only (even-odd clip)', () => {
  const ctx = recorder();
  drawTable(ctx, cam(W / 2, H / 2, 0.45), T, 2, noCamera, map);
  const clip = ctx.calls.find(([k]) => k === 'clip');
  assert.deepEqual(clip, ['clip', 'evenodd']);
  const hole = ctx.calls.filter(([k]) => k === 'rect')[1];
  const e = THEME.board.edge.width * T;
  assert.ok(hole[1] > -e && hole[1] < -e + 3, 'hole starts just inside the solid edge');
  assert.ok(hole[3] < W + 2 * e && hole[3] > W + 2 * e - 6);
  assert.equal(ctx.calls.filter(([k]) => k === 'fillRect').length, 1);
  assert.equal(ctx.calls.at(-1)[0], 'restore');
});

test('without a map the table fills the whole view', () => {
  const ctx = recorder();
  drawTable(ctx, cam(W / 2, H / 2, 1), T, 2, noCamera);
  assert.equal(ctx.calls.some(([k]) => k === 'clip'), false);
  assert.equal(ctx.calls.filter(([k]) => k === 'fillRect').length, 1);
});

test('the board ring covers the margin around the map, not the middle, and keeps the layer scale', () => {
  const m = BOARD_MARGIN * T;
  const scale = 2;
  const layer = { width: Math.ceil((W + 2 * m) * scale), height: Math.ceil((H + 2 * m) * scale) };
  const ctx = recorder();
  drawBoardRing(ctx, layer, map, T);
  const strips = ctx.calls.filter(([k]) => k === 'drawImage');
  assert.equal(strips.length, 4);
  const inside = (px, py) => strips.some(([, , , , , , x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h);
  for (const [px, py] of [[-m, -m], [W / 2, -m / 2], [W + m, H + m], [-m / 2, H / 2], [W + m / 2, H / 3], [0, 0], [W, H], [0, H], [W, 0]]) {
    assert.ok(inside(px, py), `ring covers ${px},${py}`);
  }
  assert.equal(inside(W / 2, H / 2), false, 'the terrain covers the middle');
  assert.equal(inside(T, T), false);
  for (const [, , sx, sy, sw, sh, x, y, w, h] of strips) {
    assert.ok(Math.abs(sw / w - layer.width / (W + 2 * m)) < 1e-9 && Math.abs(sh / h - layer.height / (H + 2 * m)) < 1e-9);
    assert.ok(Math.abs(sx - (x + m) * sw / w) < 1e-6 && Math.abs(sy - (y + m) * sh / h) < 1e-6);
  }
});
