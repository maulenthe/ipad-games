// Leistung (CEO 06.12., Endlos W18 ruckelt): cached building parts (src/stamp.js) and the lit terrain (render.js
// groundcache.js drawLit with createNetLight().steadyKey). The bitmaps need a browser; here: the pure rules behind them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { stampScale, stampPlace } from '../src/stamp.js';
import { createNetLight } from '../src/netlight.js';

test('stamps only at a camera scale that stands still (pinch zoom draws vectors)', () => {
  assert.equal(stampScale(2, 2), 2);
  assert.equal(stampScale(1.5, 1.5), 1.5);
  assert.equal(stampScale(1.5, 1.52), 0, 'zooming');
  assert.equal(stampScale(0, 1), 0, 'first frame');
  assert.equal(stampScale(1, 0), 0);
});

test('a stamp sits on whole device pixels, its world corner where the vector drawing would be (± 0.5 px)', () => {
  for (const [S, e, x] of [[2, 13.3, 100.25], [1.37, -250.6, 48], [1, 0, 0.5]]) {
    const p = stampPlace(S, e, x, 2);
    assert.equal(Number.isInteger(p), true);
    assert.ok(Math.abs(p + 2 - (e + S * x)) <= 0.5);
  }
});

test('performance switches exist and are on (false = old drawing for a comparison)', () => {
  const P = CONFIG.perf;
  assert.equal(P.stamps, true);
  assert.equal(P.litTerrain, true);
  assert.ok(P.stampsPerFrame >= 1 && P.stampMax >= 100 && P.stampPad >= 1);
});

test('lit terrain: the key stays while the light stays, is null while a new lamp grows, changes with the network', () => {
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  s.gold = 9999;
  const light = createNetLight();
  assert.equal(light.steadyKey(s, 0), null, 'ART O2: the HQ lamp of a fresh match switches on first');
  const k0 = light.steadyKey(s, 1);
  assert.ok(k0);
  assert.equal(light.steadyKey(s, 5), k0, 'nothing changed');
  const hq = s.buildings.find((b) => b.type === 'hq');
  let built = false;
  for (let d = 3; d < 8 && !built; d++) {
    for (const [c, r] of [[hq.col + d, hq.row], [hq.col - d, hq.row], [hq.col, hq.row + d], [hq.col, hq.row - d]]) {
      if (applyAction(s, { type: 'build', building: 'depot', col: c, row: r }).ok) { built = true; break; }
    }
  }
  assert.ok(built, 'a depot near the HQ');
  assert.equal(light.steadyKey(s, 10), null, 'the new lamp grows in');
  const k1 = light.steadyKey(s, 10 + CONFIG.netLight.grow + 0.01);
  assert.ok(k1);
  assert.notEqual(k1, k0);
});
