import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createCamera, fitBounds, setViewport, worldToScreen } from '../src/engine/camera.js';
import { ownedBounds } from '../src/sim/map.js';
import { createState } from '../src/sim/state.js';

test('the start camera centres the keep in the clear playfield in both iPad formats', () => {
  const { minZoom, maxZoom, startFitMargin, hudTop, hudBottom } = CONFIG.camera;
  for (const [width, height] of [[1180, 820], [1366, 1024]]) {
    const cam = createCamera({ minZoom, maxZoom });
    const state = createState(1, 'normal', 'endless');
    const bounds = ownedBounds(state.regions);
    setViewport(cam, width, height);
    fitBounds(cam, bounds, startFitMargin, hudTop, hudBottom);
    assert.deepEqual(worldToScreen(cam, 0, 0), { x: width / 2, y: (hudTop + height - hudBottom) / 2 });
    assert.ok(worldToScreen(cam, bounds.minX, bounds.minY).y > hudTop);
    assert.ok(worldToScreen(cam, bounds.maxX, bounds.maxY).y < height - hudBottom);
  }
});


test('the Steinkrone start camera shows the castle and the quarry in both iPad formats', () => {
  const { minZoom, maxZoom, startFitMargin, hudTop, hudBottom } = CONFIG.camera;
  const state = createState(1, 'normal', 'citadel');
  const target = CONFIG.campaigns.citadel.targetRegion;
  const quarry = state.regions.find(region => region.key === target);
  assert.equal(quarry.owned, false);
  const bounds = ownedBounds(state.regions, target);
  for (const [width, height] of [[1180, 820], [1366, 1024]]) {
    const cam = createCamera({ minZoom, maxZoom });
    setViewport(cam, width, height);
    fitBounds(cam, bounds, startFitMargin, hudTop, hudBottom);
    const topLeft = worldToScreen(cam, bounds.minX, bounds.minY);
    const bottomRight = worldToScreen(cam, bounds.maxX, bounds.maxY);
    assert.ok(topLeft.x > 0 && topLeft.y > hudTop);
    assert.ok(bottomRight.x < width && bottomRight.y < height - hudBottom);
  }
});
