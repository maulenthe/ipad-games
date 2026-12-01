// Art 2026-12-01: the selection moves left of the open panel, „Netz-Ansicht“ frames the network in the free area.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createCamera, setViewport, worldToScreen, revealLeftOf, fitBoxView } from '../src/engine/camera.js';
import { createState } from '../src/sim/state.js';
import { def } from '../src/sim/network.js';

const T = CONFIG.world.tile;
const view = (w, h, x, y, zoom = 1) => {
  const cam = createCamera({ minZoom: CONFIG.camera.minZoom, maxZoom: CONFIG.camera.maxZoom });
  setViewport(cam, w, h);
  Object.assign(cam, { x, y, zoom });
  return cam;
};

test('revealLeftOf moves a building under the panel left of it', () => {
  const cam = view(1180, 820, 600, 400);
  const panelLeft = 1180 - 14 - 344; // .info: right 14 px, 344 px wide
  // A 2-tile tower whose right edge lies 100 px under the panel.
  const x1 = cam.x + (panelLeft + 100 - 590);
  const x0 = x1 - 2 * T;
  const x = revealLeftOf(cam, x0, x1, panelLeft, CONFIG.camera.panelGap);
  assert.ok(x > cam.x, 'camera moves right in the world, the building moves left on screen');
  const after = worldToScreen({ ...cam, x }, x1, 0).x;
  assert.ok(Math.abs(after - (panelLeft - CONFIG.camera.panelGap)) < 0.5, `right edge ${after}`);
});

test('revealLeftOf keeps the camera if the building is clear of the panel', () => {
  const cam = view(1180, 820, 600, 400, 1.4);
  assert.equal(revealLeftOf(cam, 500, 560, 822, 16), cam.x);
});

test('revealLeftOf never pushes the building past the left screen edge', () => {
  const cam = view(1180, 820, 600, 400);
  const x = revealLeftOf(cam, 30, 2000, 822, 16); // wider than the free area
  const left = worldToScreen({ ...cam, x }, 30, 0).x;
  assert.ok(left >= 16 - 0.5, `left edge ${left}`);
});

for (const [w, h] of [[1180, 820], [1366, 1024]]) {
  test(`fitBoxView at ${w}×${h} puts the start network inside the free area`, () => {
    for (const id of Object.keys(CONFIG.maps)) {
      const s = createState(1, id, CONFIG.difficulty.default, 'campaign');
      const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      for (const b of s.buildings) {
        const n = def(b.type).size;
        box.x0 = Math.min(box.x0, (b.col - 1) * T); box.y0 = Math.min(box.y0, (b.row - 1) * T);
        box.x1 = Math.max(box.x1, (b.col + n + 1) * T); box.y1 = Math.max(box.y1, (b.row + n + 1) * T);
      }
      const free = { left: 12, top: 68, right: w - 370, bottom: h - 172 }; // panel open, build bar below
      const cam = view(w, h, 0, 0);
      const v = fitBoxView(cam, box, free, CONFIG.camera.startZoom);
      assert.ok(v.zoom <= CONFIG.camera.startZoom && v.zoom >= CONFIG.camera.minZoom, id);
      const at = { ...cam, ...v };
      const a = worldToScreen(at, box.x0, box.y0);
      const b = worldToScreen(at, box.x1, box.y1);
      assert.ok(a.x >= free.left - 0.5 && b.x <= free.right + 0.5, `${id} x ${a.x}..${b.x}`);
      assert.ok(a.y >= free.top - 0.5 && b.y <= free.bottom + 0.5, `${id} y ${a.y}..${b.y}`);
    }
  });
}

test('fitBoxView zooms out for a wide network, never below the min zoom', () => {
  const cam = view(1180, 820, 0, 0);
  const v = fitBoxView(cam, { x0: 0, y0: 0, x1: 40 * T, y1: 26 * T }, { left: 12, top: 68, right: 1168, bottom: 648 }, 1);
  assert.ok(v.zoom < 1 && v.zoom >= CONFIG.camera.minZoom);
});
