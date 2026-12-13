// Clean-Pass 2026-12-03 (CEO, Eisenkessel W9, 1180 × 820): the top bar lay over the top map row; a mine there was half
// hidden. At the start of every map no map row lies under the top bar, and the map focus (HQ area) stays in view.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { getMap } from '../src/sim/map.js';
import { createCamera, setViewport, worldToScreen, fitRowsView, belowBar, startRows, snapTop } from '../src/engine/camera.js';

const T = CONFIG.world.tile;
// Measured layout (smoke browser): top bar bottom 68 px, build bar top, wave button top.
const SCREENS = [{ w: 1180, h: 820, bar: 708, btn: 730 }, { w: 1366, h: 1024, bar: 912, btn: 934 }];
const TOP = 68;

/** Same steps as resetCamera in camview.js, without the DOM. */
function startView(mapId, s) {
  const map = getMap(mapId);
  const v = map.camera;
  const cam = createCamera({ minZoom: CONFIG.camera.minZoom, maxZoom: CONFIG.camera.maxZoom });
  setViewport(cam, s.w, s.h);
  cam.x = (v.col + 0.5) * T;
  cam.y = (v.row + 0.5) * T;
  cam.zoom = CONFIG.camera.startZoom;
  if (!v.rows) cam.y -= ((TOP + Math.min(s.bar, s.h)) / 2 - s.h / 2) / cam.zoom;
  const rows = startRows(v, worldToScreen(cam, 0, 0).y < TOP, map.rows, CONFIG.camera);
  if (rows) {
    const bottom = Math.min(s.bar, s.btn - CONFIG.camera.previewReserve, s.h);
    const width = v.cols ? (v.cols[1] - v.cols[0] + 1) * T : 0;
    const fit = fitRowsView(cam, rows[0] * T, (rows[1] + 1) * T, TOP, bottom, CONFIG.camera.startZoom, width);
    if (v.cols) cam.x = ((v.cols[0] + v.cols[1] + 1) / 2) * T;
    cam.y = fit.y;
    cam.zoom = fit.zoom;
  }
  cam.y = belowBar({ x: cam.x, y: cam.y, zoom: cam.zoom }, s.h, TOP).y;
  return { cam, v };
}

test('Startkamera aller 5 Karten: keine Kartenzeile unter der Kopfleiste, der Fokus bleibt sichtbar', () => {
  for (const s of SCREENS) {
    for (const id of Object.keys(CONFIG.maps)) {
      const { cam, v } = startView(id, s);
      const top = worldToScreen(cam, 0, 0).y;
      assert.ok(top >= TOP - 0.5, `${id} ${s.w}: map top at ${top.toFixed(0)} px, top bar ends at ${TOP}`);
      const focus = worldToScreen(cam, 0, (v.row + 1) * T).y;
      assert.ok(focus <= s.bar, `${id} ${s.w}: focus row ${v.row} at ${focus.toFixed(0)} px under the build bar`);
      assert.ok(cam.zoom >= CONFIG.camera.minZoom && cam.zoom <= CONFIG.camera.startZoom, `${id} zoom ${cam.zoom}`);
    }
  }
});

test('belowBar, snapTop und startRows', () => {
  assert.deepEqual(belowBar({ x: 0, y: 500, zoom: 1 }, 820, 68), { x: 0, y: 342, zoom: 1 });
  assert.deepEqual(belowBar({ x: 0, y: 300, zoom: 1 }, 820, 68), { x: 0, y: 300, zoom: 1 }, 'already below the bar');
  assert.equal(snapTop(3 * T, 4 * T), 0);
  assert.equal(snapTop(5 * T, 4 * T), 5 * T);
  const C = { topSnap: 4, focusBelow: 3 };
  assert.deepEqual(startRows({ row: 13, rows: [4, 21] }, true, 26, C), [0, 21]);
  assert.deepEqual(startRows({ row: 13, rows: [6, 21] }, true, 26, C), [6, 21]);
  assert.deepEqual(startRows({ row: 13 }, true, 26, C), [0, 16]);
  assert.equal(startRows({ row: 3 }, false, 26, C), null);
});

test('main.js nutzt die Regel im Start und in der Pfad-Ansicht des Tutorials', () => {
  // Code-Umbau Scheibe 8: resetCamera lives in camview.js
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/camview.js', import.meta.url), 'utf8')
    + readFileSync(new URL('../src/coachflow.js', import.meta.url), 'utf8'); // Code-Atlas Scheibe 25: the route view
  assert.match(main, /const rows = startRows\(v, worldToScreen\(cam, 0, 0\)\.y < top, state\.world\.rows, CONFIG\.camera\);/);
  assert.match(main, /cam\.y = belowBar\(\{ x: cam\.x, y: cam\.y, zoom: cam\.zoom \}, cam\.viewH, top\)\.y;/);
  assert.match(main, /glideTo\(belowBar\(fitBoxView\(cam, box, free, CONFIG\.camera\.startZoom\), cam\.viewH, free\.top\)\);/);
});
