import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawSlopes, slopeFlashStrength, drawSlopeFlash, eachHachure } from '../src/slopeview.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';

test('the lesson highlight fades and stops without changing the canvas state', () => {
  assert.equal(slopeFlashStrength(-1, 2), 0);
  assert.equal(slopeFlashStrength(0, 2), 1);
  assert.equal(slopeFlashStrength(1, 2), 0.5);
  assert.equal(slopeFlashStrength(2, 2), 0);
  const calls = [];
  const ctx = { save() { calls.push('save'); }, restore() { calls.push('restore'); },
    fillRect(...rect) { calls.push(rect); } };
  drawSlopeFlash(ctx, { biome: 'winter', slopes: [[13, 2, 4, 22]] }, 48, 0.5); // the glacier: the whole band
  assert.deepEqual(calls, ['save', [624, 96, 192, 1056], 'restore']);
});

// ART U2 (Art 09.12.): the Bergpass slope is hachures down the fall line (west), not a fence-and-arrow barcode.
const map = getMap('bergpass');
const H = THEME.slopeArt; // the hachure geometry (night look; ART AF1 by day: mountain-day.test.js)
const T = 40;

test('hachures run down the fall line, half as long at the bottom edge, never on the path', () => {
  const list = [];
  eachHachure(map, map.slopes[0], T, (x0, y0, x1, y1, u) => list.push({ x0, y0, x1, y1, u }));
  assert.ok(list.length > 100);
  for (const h of list) {
    assert.equal(h.y0, h.y1, 'the plateau is east: strokes run east to west');
    assert.ok(h.x1 < h.x0);
    assert.notEqual(map.terrainAt(Math.floor((h.x0 + h.x1) / 2 / T), Math.floor(h.y0 / T)), TERRAIN.path);
  }
  const top = list.filter((h) => h.u === 0);
  const low = list.reduce((a, b) => (b.u > a.u ? b : a));
  const avg = (l) => l.reduce((a, h) => a + h.x0 - h.x1, 0) / l.length / T;
  assert.ok(Math.abs(avg(top) - H.len) < H.len * 0.1, 'full length at the top edge');
  assert.ok(avg(list.filter((h) => h.u === low.u)) < H.len * 0.65, 'about half as long at the bottom edge');
  assert.ok(top[0].x0 === 19 * T, 'the top edge is the east side of the slope');
});

// QA-Spaß 13.12. (Bergpass: „wie ein Lineal … mit Klammern ]“): wedges that narrow downhill, no top-edge line, no fences.
test('hachures are wedges over at most 25 % of the slope; no top-edge line, no fences', () => {
  let ink = 0;
  eachHachure(map, map.slopes[0], T, (x0, y0, x1, y1) => { ink += (Math.hypot(x1 - x0, y1 - y0) * H.wedge * T) / 2; });
  const [, , w, h] = map.slopes[0];
  assert.ok(ink / (w * h * T * T) <= 0.25, `share ${(ink / (w * h * T * T)).toFixed(2)}`);
  assert.ok(H.wedge * 40 >= 6 && H.len >= 0.6, 'large enough to read at start zoom');
  const ops = [];
  const ctx = new Proxy({}, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'createLinearGradient') return () => ({ addColorStop() {} });
      if (k === 'stroke') return () => ops.push('stroke');
      if (k === 'fill') return () => ops.push(`fill ${o.fillStyle}`);
      if (k === 'closePath') return () => { o.wedges = (o.wedges ?? 0) + 1; };
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  drawSlopes(ctx, { ...map, day: false }, T); // ART AF1: the wedges are the night look; by day see mountain-day.test.js
  assert.deepEqual(ops, Array(H.fadeSteps).fill(`fill ${H.color}`), 'one sign type: wedges, no lines');
  let n = 0;
  eachHachure(map, map.slopes[0], T, () => { n++; });
  assert.equal(ctx.wedges, n, 'one closed wedge per hachure');
});

test('the lesson runs the light down the hachures instead of filling the band', () => {
  const lit = (strength) => {
    const us = [];
    const ctx = new Proxy({}, {
      get(o, k) {
        if (k in o) return o[k];
        if (k === 'fillRect') return () => { throw new Error('no band fill on the Bergpass'); };
        if (k === 'stroke') return () => us.push(o.globalAlpha);
        return () => {};
      },
      set(o, k, v) { o[k] = v; return true; },
    });
    drawSlopeFlash(ctx, map, T, strength);
    return us;
  };
  assert.ok(lit(1).length > 0 && lit(1).every((a) => a <= CONFIG.anim.slopeFlash.hachureA));
  assert.equal(lit(0).length, 0);
});

// ART Y2/Y4 (Art 12.12.): strokes only in the top `depth` tiles under the top edge, rows in brick bond – a full field of
// equal strokes read like rain or a ruler. Below the band the slope is only the ground tilt.
test('hachures stand in the top two tiles in brick bond, the lower slope stays free', () => {
  const list = [];
  eachHachure(map, map.slopes[0], T, (x0, y0, x1, y1, u) => list.push({ x0, y0, x1, y1, u }));
  const top = 19 * T; // plateau east: the top edge is the east side
  for (const h of list) assert.ok(top - h.x1 <= H.depth * T + 1e-6, `stroke ends ${(top - h.x1) / T} tiles below the edge`);
  // brick bond: the second row starts half a gap further along the edge than the first
  const rows = [...new Set(list.map((h) => h.x0))].sort((a, b) => b - a);
  const first = (x) => Math.min(...list.filter((h) => h.x0 === x).map((h) => h.y0)) / T;
  const shift = Math.abs(first(rows[1]) - first(rows[0]));
  assert.ok(Math.abs(shift - H.every / 2) <= 2 * H.jitter + 1e-6, `row shift ${shift.toFixed(2)} tiles`);
});
