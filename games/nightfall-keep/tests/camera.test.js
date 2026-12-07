import test from 'node:test';
import assert from 'node:assert/strict';
import { offscreenAttacks } from '../src/attack-view.js';
import { CONFIG } from '../src/config.js';
import { createCamera, fitBounds, setViewport, worldToScreen } from '../src/engine/camera.js';
import { attackEntrance, nightViewBounds, ownedBounds } from '../src/sim/map.js';
import { createState } from '../src/sim/state.js';
import { planNight } from '../src/sim/waves.js';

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


test('the night camera includes attack entrances beyond the owned land', () => {
  const { minZoom, maxZoom, startFitMargin, hudTop, hudBottom } = CONFIG.camera;
  const state = createState(1, 'normal', 'short');
  state.wave = planNight(state, 4);
  const entrances = state.wave.attacks.map(({ pathId }) => attackEntrance(state.paths[pathId]));
  const owned = ownedBounds(state.regions);
  assert.ok(entrances.length > 1);
  assert.ok(entrances.some(({ x, y }) => x < owned.minX || x > owned.maxX || y < owned.minY || y > owned.maxY));
  for (const [width, height] of [[1180, 820], [1366, 1024]]) {
    const cam = createCamera({ x: 400, y: 80, zoom: maxZoom, minZoom, maxZoom });
    setViewport(cam, width, height);
    fitBounds(cam, nightViewBounds(state), startFitMargin, hudTop, hudBottom);
    for (const point of [{ x: 0, y: 0 }, ...entrances]) {
      const { x, y } = worldToScreen(cam, point.x, point.y);
      assert.ok(x > 0 && x < width && y > hudTop && y < height - hudBottom);
    }
  }
});


test('an active road offscreen has a direction and its planned enemy count', () => {
  const state = createState(7, 'normal', 'short');
  state.wave = planNight(state, 4);
  const { minZoom, maxZoom, startFitMargin, hudTop, hudBottom } = CONFIG.camera;
  const cam = createCamera({ minZoom, maxZoom });
  setViewport(cam, 1366, 1024);
  fitBounds(cam, nightViewBounds(state), startFitMargin, hudTop, hudBottom);
  assert.deepEqual(offscreenAttacks(state, cam, hudTop, 0), []);
  cam.x += cam.viewW / cam.zoom;
  const offscreen = offscreenAttacks(state, cam, hudTop, 0);
  assert.deepEqual(offscreen.map(({ pathId }) => pathId), state.wave.attacks.map(({ pathId }) => pathId));
  assert.ok(offscreen.every(({ arrow }) => ['↖', '←', '↙'].includes(arrow)));
  for (const { pathId, name, count } of offscreen) {
    assert.equal(name, state.regions[state.paths[pathId].sourceId].name);
    assert.equal(count, state.wave.queue.filter(entry => entry.pathId === pathId).length);
  }
});
