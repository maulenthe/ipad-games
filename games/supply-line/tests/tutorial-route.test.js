// Art 2026-12-01: tutorial step 1 names the gate at the path end. The player sees the whole way of the
// enemies (entrance to gate), the gate has its own frame, and the tutorial card covers no path tile.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { getMap, routeBox, gateSpot } from '../src/sim/map.js';
import { fitBoxView, worldToScreen } from '../src/engine/camera.js';
import { pathTilesUnder } from '../src/dodge.js';

const T = CONFIG.world.tile;
const map = getMap(CONFIG.tutorialMap);
const welcome = CONFIG.tutorial.steps[0];
// Screen rectangles measured in Chromium at 1180 × 820 (v0.63.3): top bar bottom, preview top (wave 1),
// coach card (bottom left, 3 lines of text).
const cam = { x: 0, y: 0, zoom: 1, minZoom: CONFIG.camera.minZoom, viewW: 1180, viewH: 820 };
const card = { x: 14, y: 532, w: 330, h: 180 };
const m = CONFIG.camera.freeMargin;
const free = { left: m, top: 60 + m, right: 1180 - m, bottom: Math.min(651 - m, card.y - m) };

function routeView() {
  const b = routeBox(map, CONFIG.tutorial.routePad);
  return fitBoxView(cam, { x0: b.x0 * T, y0: b.y0 * T, x1: b.x1 * T, y1: b.y1 * T }, free, CONFIG.camera.startZoom);
}

test('step 1 marks the gate and shows the whole route', () => {
  assert.equal(welcome.gate, true);
  assert.equal(welcome.view, 'route');
  assert.match(welcome.text, /Tor/);
});

test('route box holds every path point and stays inside the map', () => {
  const b = routeBox(map, 1);
  assert.ok(b.x0 >= 0 && b.y0 >= 0 && b.x1 <= map.cols && b.y1 <= map.rows);
  for (const r of map.routes) {
    for (const [x, y] of r.pts) {
      const cx = Math.min(Math.max(x, 0.5), map.cols - 0.5);
      assert.ok(cx >= b.x0 && cx <= b.x1 && y >= b.y0 && y <= b.y1, `path point ${x},${y} outside the box`);
    }
  }
});

test('route view at 1180 × 820: entrance, every bend and the gate lie in the free area above the card', () => {
  const v = { ...cam, ...routeView() };
  assert.ok(v.zoom >= CONFIG.camera.minZoom);
  for (const [x, y] of map.routes[0].pts) {
    const cx = Math.min(Math.max(x, 0.5), map.cols - 0.5); // entrance and gate lie just outside the map
    const p = worldToScreen(v, cx * T, y * T);
    assert.ok(p.x >= free.left - 1 && p.x <= free.right + 1 && p.y >= free.top - 1 && p.y <= free.bottom + 1, `bend ${x},${y} at ${Math.round(p.x)},${Math.round(p.y)}`);
  }
  const g = gateSpot(map, 0);
  const gp = worldToScreen(v, g.x * T, g.y * T);
  assert.ok(gp.x > 0 && gp.x < cam.viewW && gp.y > free.top && gp.y < card.y, 'gate on screen, above the card');
});

test('the tutorial card covers no path tile in the route view', () => {
  const v = { ...cam, ...routeView() };
  // Screen rect of the card in world px.
  const world = { x: v.x + (card.x - cam.viewW / 2) / v.zoom, y: v.y + (card.y - cam.viewH / 2) / v.zoom, w: card.w / v.zoom, h: card.h / v.zoom };
  assert.equal(pathTilesUnder(map, world, T), 0);
});
