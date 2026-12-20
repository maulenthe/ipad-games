// Fog instead of a map edge (Gesellschafter 20.12.).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { createState } from '../src/sim/state.js';
import { terrainOf } from '../src/sim/terrain.js';
import { nightViewBounds, pointOnPath, spawnDistance, villageBounds } from '../src/sim/map.js';
import { bankPlace, drawFog, fogAt, fogBounds, fogStart } from '../src/fog.js';
import { createCamera, dragBy, setViewport, settleCamera } from '../src/engine/camera.js';
import { attachInput } from '../src/engine/input.js';

const MAPS = [...CONFIG.campaignOrder, 'endless'];
const F = CONFIG.map.fog;

test('every map: the village and the camps are clear, every road starts in the fog, the edge of the map is gone', () => {
  for (const map of MAPS) {
    const s = createState(1, 'normal', map);
    const start = fogStart(s.paths);
    assert.ok(start <= CONFIG.map.half - F.depth, map);
    assert.equal(fogAt(start, 0, 0), 0);
    for (const path of s.paths) {
      const camp = pointOnPath(path, spawnDistance(path));
      assert.equal(fogAt(start, camp.x, camp.y), 0, map + ': the camp stands in clear air');
      assert.ok(fogAt(start, path.pts[0].x, path.pts[0].y) > 0, map + ': enemies appear inside the fog');
    }
    const view = nightViewBounds(s, terrainOf(s));
    for (const [x, y] of [[view.minX, view.minY], [view.maxX, view.maxY], [view.maxX, view.minY]]) assert.equal(fogAt(start, x, y), 0, map + ': the night view is clear');
    const h = CONFIG.map.half;
    for (const [x, y] of [[h, 0], [0, -h], [h, h], [-h, h * 0.5], [h + 500, 0]]) assert.equal(fogAt(start, x, y), 1, map + ': nothing of the land is left at the edge');
    // Thicker step by step on the way out, never a line.
    let last = 0;
    for (let x = 0; x <= h; x += 10) { const f = fogAt(start, x, 0); assert.ok(f >= last && f - last < 0.06, map + ' at ' + x); last = f; }
  }
  assert.equal(fogStart(createState(1, 'normal', 'graupass').paths), 780 - F.lead, 'Graupass: the roads start close, the fog comes closer');
});

test('the usual views cost nothing: no fog picture is drawn while only clear land shows', () => {
  const calls = [];
  const ctx = { globalAlpha: 1, drawImage: (...a) => calls.push(a) };
  for (const map of MAPS) {
    const s = createState(1, 'normal', map);
    const t = terrainOf(s);
    for (const b of [villageBounds(t), nightViewBounds(s, t)]) {
      const m = CONFIG.camera.fitMargin;
      assert.equal(drawFog(ctx, s.paths, { minX: b.minX * m, minY: b.minY * m, maxX: b.maxX * m, maxY: b.maxY * m }, 0, 0), false, map);
    }
  }
  assert.equal(calls.length, 0);
});

test('the fog banks drift slowly along the rim and stay inside the fog', () => {
  const start = 950;
  const a = { x: 0, y: 0, rx: 0, ry: 0 }; const b = { x: 0, y: 0, rx: 0, ry: 0 };
  for (let i = 0; i < THEME.fog.banks; i++) {
    bankPlace(start, i, THEME.fog.banks, 100, a);
    assert.ok(Math.max(Math.abs(a.x), Math.abs(a.y)) >= start, 'bank ' + i + ' floats in the fog, not over the village');
    assert.ok(a.rx >= THEME.fog.bank[0] && a.rx <= THEME.fog.bank[1]);
    bankPlace(start, i, THEME.fog.banks, 101, b);
    const moved = Math.hypot(b.x - a.x, b.y - a.y);
    assert.ok(moved > 0 && moved < 12, 'slow drift, got ' + moved.toFixed(1) + ' px in a second');
  }
});

test('the camera stops softly before the edge: the finger pulls it a little past the bounds, then it comes back', () => {
  const s = createState(1, 'normal', 'ford');
  const cam = createCamera({ bounds: fogBounds(s.paths) });
  setViewport(cam, 1180, 820);
  const max = cam.bounds.maxX;
  assert.equal(max, fogStart(s.paths) - F.camera);
  assert.equal(fogAt(fogStart(s.paths), max, 0), 0, 'the middle of the view stays on clear land');
  for (const map of MAPS) {
    const paths = createState(1, 'normal', map).paths;
    const reach = fogBounds(paths).maxX + 1180 / 2; // right screen edge at zoom 1, camera at its stop
    for (const { pts } of paths) assert.ok(Math.max(Math.abs(pts[0].x), Math.abs(pts[0].y)) < reach, map + ': the player can look at every spot where enemies appear');
    assert.ok(fogAt(fogStart(paths), reach, 0) > 0.9, map + ': at the stop the screen edge lies in thick fog');
  }
  const { rubber, give, settle } = CONFIG.camera;
  dragBy(cam, -400, 0, rubber, give);
  assert.equal(cam.x, 400, 'inside the bounds the view follows the finger 1:1');
  cam.x = max - 10;
  dragBy(cam, -110, 0, rubber, give);
  assert.ok(Math.abs(cam.x - (max + 100 * rubber)) < 1e-9, 'past the bounds only a fifth of the way');
  dragBy(cam, -5000, 0, rubber, give);
  assert.equal(cam.x, max + give / cam.zoom, 'and never further than the give');
  dragBy(cam, 30, 0, rubber, give);
  assert.ok(Math.abs(cam.x - (max + give - 30 * rubber)) < 1e-9, 'the way back follows the finger the same way (no jump)');
  let frames = 0;
  while (settleCamera(cam, 1 / 60, settle) && frames < 120) frames++;
  assert.equal(cam.x, max);
  assert.ok(frames > 3 && frames < 60, 'comes back fast but not in one jump: ' + frames + ' frames');
  assert.equal(settleCamera(cam, 1 / 60, settle), false, 'at rest inside the bounds');
});

test('the input reports when the fingers leave the map after a pan', () => {
  const canvas = new EventTarget();
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0 });
  const calls = [];
  attachInput(canvas, { onPanStart: () => calls.push('start'), onPan: () => calls.push('pan'), onPanEnd: () => calls.push('end'), onTap: () => calls.push('tap') });
  const pointer = (type, x, y) => { const e = new Event(type); Object.assign(e, { pointerId: 1, clientX: x, clientY: y }); canvas.dispatchEvent(e); };
  pointer('pointerdown', 20, 20); pointer('pointermove', 60, 20); pointer('pointermove', 90, 20); pointer('pointerup', 90, 20);
  assert.deepEqual(calls, ['start', 'pan', 'pan', 'end']);
  calls.length = 0;
  pointer('pointerdown', 20, 20); pointer('pointerup', 20, 20);
  assert.deepEqual(calls, ['tap'], 'a tap is no pan');
});
