// NK-139: mountains with a ridge and rocky knolls on the alpine map (render-only, no DOM).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { terrainOf } from '../src/sim/terrain.js';
import { blendPalette } from '../src/theme.js';
import { paintLandscape } from '../src/landscape.js';

/** A canvas stand-in that records every point the painter visits. */
function recorder() {
  const points = [];
  const gradient = { addColorStop() {} };
  const ctx = new Proxy({ points }, {
    get(target, key) {
      if (key in target) return target[key];
      if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => gradient;
      if (['moveTo', 'lineTo', 'quadraticCurveTo', 'ellipse', 'arc', 'rect', 'fillRect'].includes(key)) {
        return (...a) => { for (let k = 0; k + 1 < a.length && k < 6; k += 2) points.push([a[k], a[k + 1]]); };
      }
      return () => {};
    },
    set() { return true; },
  });
  return ctx;
}

test('landscape: every map paints by day and night without a broken point', () => {
  for (const map of Object.keys(CONFIG.campaigns)) {
    const state = createState(1, 'normal', map);
    const T = terrainOf(state);
    for (const t of [0, 1]) {
      const c = recorder();
      paintLandscape(c, state, T, { x: -1400, y: -1400, w: 2800, h: 2800 }, t, blendPalette(t));
      assert.ok(c.points.length > 1000, map);
      assert.ok(c.points.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)), `${map}: NaN point`);
    }
  }
});

test('landscape: the alpine knolls stay on their hill circle (the build rule)', () => {
  const state = createState(1, 'normal', 'summit');
  const T = terrainOf(state);
  const c = recorder();
  paintLandscape(c, state, T, { x: -1400, y: -1400, w: 2800, h: 2800 }, 0, blendPalette(0));
  for (const [hx, hy, r] of T.hills) {
    const near = c.points.filter(([x, y]) => Math.hypot(x - hx, y - hy) < r * 1.3);
    assert.ok(near.length > 50, 'the knoll is drawn');
    // Shadow, boulders and their shade may reach a little past the rim; nothing of the knoll sprawls further.
    const ring = c.points.filter(([x, y]) => { const d = Math.hypot(x - hx, y - hy); return d > r * 1.15 && d < r * 1.25; });
    assert.ok(ring.length < near.length * 0.2, 'little drawn just outside the knoll');
  }
});
