import test from 'node:test';
import assert from 'node:assert/strict';
import { createCamera, setViewport, panToShow, worldToScreen } from '../src/engine/camera.js';

test('panToShow moves a point from under the build panel into the free rectangle', () => {
  const cam = createCamera({ x: 0, y: 0, zoom: 1 });
  setViewport(cam, 1180, 820);
  const rect = { left: 160, top: 180, right: 1180 - 388 - 160, bottom: 710 };
  panToShow(cam, 400, 0, rect); // screen x 990: under the panel
  const s = worldToScreen(cam, 400, 0);
  assert.equal(s.x, rect.right);
  assert.equal(s.y, 410);
});

test('panToShow leaves the camera alone when the point is already free', () => {
  const cam = createCamera({ x: 10, y: 20, zoom: 0.8 });
  setViewport(cam, 1366, 1024);
  panToShow(cam, 0, 0, { left: 100, top: 100, right: 800, bottom: 900 });
  assert.deepEqual([cam.x, cam.y], [10, 20]);
});

test('NK-142: the day view of Klippenwacht reaches past the cliff edge, other maps stay square', async () => {
  const { villageBounds } = await import('../src/sim/map.js');
  const { CONFIG } = await import('../src/config.js');
  const cliff = villageBounds(CONFIG.campaigns.cliff.terrain);
  assert.equal(cliff.maxX, CONFIG.campaigns.cliff.terrain.view.maxX);
  assert.equal(cliff.minX, cliff.minY, "the west side stays as it was");
  const g = villageBounds(CONFIG.campaigns.graupass.terrain);
  assert.equal(g.maxX, -g.minX);
});
