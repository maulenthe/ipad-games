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
  // Own face 08.12.: the inner lanes run right above (row hq − 1) and below (row hq + 2) the HQ.
  assert.ok(rows[0] <= m.hq.row - 1 && m.hq.row + 2 <= rows[1], 'inner lanes of both fronts');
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

// QA 2026-12-01: Messingküste starts with both piers in view, the south pier above the wave preview.
test('Messingküste start rows hold both pier paths', () => {
  const m = CONFIG.maps.messingkueste;
  const rows = m.camera.rows;
  // Own face 09.12.: the south pier comes up from the bottom edge – its label row is where it lands.
  const pierRows = [m.path[0][1], Math.floor(m.piers[1].label[1])];
  for (const r of pierRows) assert.ok(r >= rows[0] && r <= rows[1], `pier row ${r} in ${rows}`);
});

for (const [w, h, top, btnTop, previewTop] of [[1180, 820, 56, 727, 650], [1366, 1024, 56, 931, 854]]) {
  test(`Messingküste at ${w}×${h}: both piers on screen, the south pier above the wave preview`, () => {
    const m = CONFIG.maps.messingkueste;
    const cam = createCamera({ minZoom: CONFIG.camera.minZoom, maxZoom: CONFIG.camera.maxZoom });
    setViewport(cam, w, h);
    const [c0, c1] = m.camera.cols;
    const fit = fitRowsView(cam, m.camera.rows[0] * T, (m.camera.rows[1] + 1) * T, top, btnTop - CONFIG.camera.previewReserve, CONFIG.camera.startZoom, (c1 - c0 + 1) * T);
    cam.zoom = fit.zoom;
    cam.x = ((c0 + c1 + 1) / 2) * T;
    cam.y = fit.y;
    const south = worldToScreen(cam, c1 * T, (Math.floor(m.piers[1].label[1]) + 1) * T);
    const north = worldToScreen(cam, c1 * T, m.path[0][1] * T);
    assert.ok(south.y <= previewTop, `south pier bottom ${south.y} above the preview ${previewTop}`);
    assert.ok(north.y >= top - 0.5, `north pier ${north.y} below the top bar`);
    assert.ok(south.x <= w && south.x >= 0, `pier column on screen (${south.x})`);
  });
}
