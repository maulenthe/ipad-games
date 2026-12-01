// QA 2026-12-01: Eisenkessel starts with a view that shows ore, coal and both inner fronts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createCamera, setViewport, worldToScreen, fitRowsView } from '../src/engine/camera.js';

const T = CONFIG.world.tile;
const inRect = ([c, r, w, h], rows) => r >= rows[0] && r + h - 1 <= rows[1];

test('Eisenkessel start rows hold ore, coal and both inner lanes', () => {
  const m = CONFIG.maps.eisenkessel;
  const rows = m.camera.rows;
  for (const rect of [...m.resources.ore, ...m.resources.coal]) assert.ok(inRect(rect, rows), `rect ${rect}`);
  assert.ok(rows[0] <= m.path[0][1] && m.fronts[0][0][1] <= rows[1], 'inner lanes of both fronts');
});

for (const [w, h, top, bar] of [[1180, 820, 56, 700], [1366, 1024, 56, 900]]) {
  test(`fitRowsView at ${w}×${h}: the rows sit between top bar and build bar`, () => {
    const m = CONFIG.maps.eisenkessel;
    const cam = createCamera({ minZoom: CONFIG.camera.minZoom, maxZoom: CONFIG.camera.maxZoom });
    setViewport(cam, w, h);
    const fit = fitRowsView(cam, m.camera.rows[0] * T, (m.camera.rows[1] + 1) * T, top, bar, CONFIG.camera.startZoom);
    cam.zoom = fit.zoom;
    cam.x = (m.camera.col + 0.5) * T;
    cam.y = fit.y;
    assert.ok(fit.zoom <= CONFIG.camera.startZoom && fit.zoom >= CONFIG.camera.minZoom);
    const a = worldToScreen(cam, 0, m.camera.rows[0] * T);
    const b = worldToScreen(cam, 0, (m.camera.rows[1] + 1) * T);
    assert.ok(a.y >= top - 0.5, `top ${a.y}`);
    assert.ok(b.y <= bar + 0.5, `bottom ${b.y}`);
  });
}

test('fitRowsView never zooms in past the start zoom for a small band', () => {
  const cam = createCamera({ minZoom: 0.45 });
  setViewport(cam, 1180, 820);
  assert.equal(fitRowsView(cam, 0, 2 * T, 56, 700, 1).zoom, 1);
});
