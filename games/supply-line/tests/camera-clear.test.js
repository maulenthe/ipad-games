// U9 „Karte frei“ (POLISH 2): the start view puts no path tile and no part of the HQ under the HUD.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearView, viewRange, zoomTries, worldToScreen } from '../src/engine/camera.js';

const T = 48;
const cam = { viewW: 1180, viewH: 820 };
// HUD at 1180 × 820: top bar, build tabs + bar, wave button with the preview over it, bottom-left buttons.
const HUD = [
  { left: -12, top: -12, right: 1192, bottom: 80 },
  { left: 364, top: 656, right: 815, bottom: 820 },
  { left: 964, top: 634, right: 1178, bottom: 820 },
  { left: 2, top: 714, right: 212, bottom: 820 },
];
const board = { w: 40 * T, h: 26 * T };
const opts = (zoom, rows = false) => ({ T, zooms: zoomTries(zoom, 0.45, rows ? zoom : 1, 0.92), reach: 8, step: 0.5, top: 68, edge: 1.5 * T, bottom: 656 });
const under = (p) => HUD.some((r) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom);
const onScreen = (p) => p.x >= 0 && p.y >= 0 && p.x <= cam.viewW && p.y <= cam.viewH;
// A path along row 14 from the left edge to the HQ, then down to the bottom edge at column 22.
const path = [];
for (let c = 0; c <= 22; c++) path.push([(c + 0.5) * T, 14.5 * T]);
for (let r = 15; r < 26; r++) path.push([22.5 * T, (r + 0.5) * T]);
const hq = { x0: 9.5 * T, y0: 9.5 * T, x1: 12.5 * T, y1: 12.5 * T };

test('zoomTries: own zoom first, then one step out and in, all inside the limits', () => {
  const z = zoomTries(0.8, 0.6, 1, 0.9);
  assert.equal(z[0], 0.8);
  assert.ok(Math.abs(z[1] - 0.72) < 1e-9 && Math.abs(z[2] - 0.8 / 0.9) < 1e-9);
  assert.ok(z.every((v) => v >= 0.6 - 1e-6 && v <= 1 + 1e-6));
  assert.deepEqual(zoomTries(0.5, 0.5, 0.5, 0.9), [0.5]);
});

test('viewRange: the map top never lies under the top bar, at most `edge` of table beside the board', () => {
  const r = viewRange(cam, 1, board.w, board.h, 68, 72);
  assert.equal(r.y1, 410 - 68); // map top exactly at the bar
  assert.equal(r.y0, 410 - 68 - 72);
  assert.equal(r.x0, 590 - 72);
  assert.equal(r.x1, board.w - 590 + 72);
  const small = viewRange(cam, 0.45, board.w, board.h, 68, 72);
  assert.equal(small.x0, board.w / 2); // narrower than the screen: centred
});

test('clearView: a start view with the path under the build bar moves until no path tile is covered', () => {
  const start = { x: 16 * T, y: 9 * T, zoom: 1 };
  const before = path.filter(([x, y]) => { const p = worldToScreen({ ...cam, ...start }, x, y); return onScreen(p) && under(p); }).length;
  assert.ok(before > 0, 'the test view starts with covered path tiles');
  const v = clearView(cam, start, path, hq, HUD, board, opts(1));
  assert.equal(v.hidden, 0);
  const at = { ...cam, ...v };
  for (const [x, y] of path) { const p = worldToScreen(at, x, y); assert.ok(!onScreen(p) || !under(p)); }
  const a = worldToScreen(at, hq.x0, hq.y0);
  const b = worldToScreen(at, hq.x1, hq.y1);
  assert.ok(onScreen(a) && onScreen(b) && !under(a) && !under(b), 'the HQ stays in the free area');
  assert.ok(v.y <= (410 - 68) / v.zoom + 1e-6, 'the map top stays below the top bar');
});

test('clearView: a clear view stays as it is', () => {
  const start = { x: 12 * T, y: 7 * T, zoom: 1 };
  const free = [14, 15, 16, 17, 18].map((c) => [(c + 0.5) * T, 8.5 * T]);
  const v = clearView(cam, start, free, { x0: 12 * T, y0: 4 * T, x1: 15 * T, y1: 7 * T }, HUD, board, opts(1));
  assert.deepEqual({ x: v.x, y: v.y, zoom: v.zoom, hidden: v.hidden }, { x: start.x, y: Math.min(start.y, 342), zoom: 1, hidden: 0 });
});

test('clearView: a map with named rows only zooms out', () => {
  const start = { x: 20 * T, y: 9 * T, zoom: 0.6 };
  const v = clearView(cam, start, path, hq, HUD, board, opts(0.6, true));
  assert.ok(v.zoom <= 0.6 + 1e-9);
});

test('POLISH 2 „Kamera zeigt Schwarz“: panning shows at most `edge` of table beside the board', async () => {
  const { clampCamera, createCamera, setViewport, worldToScreen: w2s } = await import('../src/engine/camera.js');
  const c = createCamera({ x: 0, y: 0, zoom: 1, bounds: { minX: 0, minY: 0, maxX: board.w, maxY: board.h } });
  Object.assign(c, { edge: 72, top: 68, bottom: 656 });
  setViewport(c, 1180, 820);
  // Dragged into the top left corner: the board edge stays at most 72 px from the screen edge and the top bar.
  const tl = w2s(c, 0, 0);
  assert.ok(tl.x <= 72 + 1e-6 && tl.x >= 0, `left edge at ${tl.x}`);
  assert.ok(tl.y <= 68 + 72 + 1e-6 && tl.y >= 68 - 1e-6, `top edge at ${tl.y}`);
  // Bottom right: the board bottom ends at most 72 px above the build bar.
  c.x = board.w * 2; c.y = board.h * 2; clampCamera(c);
  const br = w2s(c, board.w, board.h);
  assert.ok(br.x >= 1180 - 72 - 1e-6, `right edge at ${br.x}`);
  assert.ok(br.y >= 656 - 72 - 1e-6, `bottom edge at ${br.y}`);
  // Zoomed out below the board size: the board stays centred.
  c.zoom = 0.45; c.x = 0; clampCamera(c);
  assert.equal(c.x, board.w / 2);
  // Without an edge (old saves of the camera, tests): the plain centre bounds hold.
  const plain = createCamera({ x: -50, y: -50, bounds: { minX: 0, minY: 0, maxX: 10, maxY: 10 } });
  clampCamera(plain);
  assert.deepEqual([plain.x, plain.y], [0, 0]);
});
