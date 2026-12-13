// ART AB (Art 13.12.) „Wasser hat Tiefe, keine Stufen.“ The coast sea: a soft depth gradient (AB1), rare glints (AB2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THEME } from '../src/theme.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { shoreDistance, depthField, depthColour, glintSpots, quayCorners } from '../src/seaview.js';

const COAST = ['salzkueste', 'vorposten', 'hafenfestung'];

// CIE L* of an sRGB colour [r, g, b] (0..255).
const lstar = ([r, g, b]) => {
  const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const y = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y;
};
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

test('AB1: the distance to the land is Euclidean – round corners, 0 at the shore, capped at the last stop', () => {
  const map = getMap('salzkueste');
  const cap = THEME.coastArt.depthStops.at(-1);
  let sea = 0;
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const d = shoreDistance(map, c + 0.5, r + 0.5);
      assert.ok(d >= 0 && d <= cap);
      const t = map.terrainAt(c, r);
      if (t !== TERRAIN.water && t !== TERRAIN.path && t !== TERRAIN.bridge) assert.equal(d, 0, `land ${c},${r}`);
      if (t === TERRAIN.water && d >= cap) sea += 1;
    }
  }
  assert.ok(sea > 0, 'the basin reaches open sea');
  // A water tile diagonal to a land corner: the Chebyshev steps said 1 tile, the Euclidean distance is √2 × 0.5.
  const fake = { cols: 3, rows: 3, terrainAt: (c, r) => (c === 0 && r === 0 ? TERRAIN.ground : c < 0 || r < 0 || c > 2 || r > 2 ? -1 : TERRAIN.water) };
  assert.ok(Math.abs(shoreDistance(fake, 1.5, 1.5) - Math.SQRT2 * 0.5) < 1e-9);
});

test('AB1: the ladder colours hit the Q3 values at the stops and stay between shallow and the open sea', () => {
  const L = THEME.coastArt.depthDay;
  THEME.coastArt.depthStops.forEach((d, i) => assert.deepEqual(depthColour(L, d), hex(L[i]), `stop ${d}`));
  assert.deepEqual(depthColour(L, 99), hex(L.at(-1)));
  assert.equal(THEME.coastArt.depthStops.length, L.length);
  assert.equal(THEME.coastArt.depth.length, L.length, 'night uses the same stops');
});

test('AB Prüfung 1: along any row across the basin the lightness never jumps more than 3 L* between neighbours', () => {
  for (const id of COAST) {
    const map = getMap(id);
    const F = depthField(map);
    const wet = (i, j) => map.terrainAt(Math.floor(i / F.px), Math.floor(j / F.px)) === TERRAIN.water;
    for (const ladder of [THEME.coastArt.depthDay, THEME.coastArt.depth]) {
      let worst = 0;
      for (let j = 0; j < F.h; j++) {
        for (let i = 1; i < F.w; i++) {
          if (!wet(i, j) || !wet(i - 1, j)) continue;
          const a = lstar(depthColour(ladder, F.d[j * F.w + i - 1]));
          const b = lstar(depthColour(ladder, F.d[j * F.w + i]));
          worst = Math.max(worst, Math.abs(a - b));
        }
      }
      assert.ok(worst <= 3, `${id}: step ${worst.toFixed(2)} L*`);
    }
  }
});

test('AB2: glints on at most 25 % of the water tiles, one per tile, never two side by side at the same height', () => {
  const G = THEME.coastArt.glint;
  for (const id of COAST) {
    const map = getMap(id);
    let water = 0;
    for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) if (map.terrainAt(c, r) === TERRAIN.water) water += 1;
    const list = glintSpots(map);
    if (!water) { assert.equal(list.length, 0, id); continue; } // Vorposten: a coast without sea
    assert.ok(list.length >= 5 && list.length <= water * 0.25, `${id}: ${list.length} / ${water}`);
    const at = new Map();
    for (const s of list) {
      const c = Math.floor(s.x);
      const r = Math.floor(s.y);
      assert.equal(map.terrainAt(c, r), TERRAIN.water, `${id}: glint on water`);
      assert.ok(!at.has(`${c},${r}`), 'one per tile');
      at.set(`${c},${r}`, s);
      assert.ok(s.x - c >= G.inset - 1e-9 && s.x - c <= 1 - G.inset + 1e-9);
      assert.ok(Math.abs(s.a) <= (G.tilt * Math.PI) / 180 + 1e-9, 'lies flat ± 10°');
    }
    for (const s of list) {
      const n = at.get(`${Math.floor(s.x) + 1},${Math.floor(s.y)}`);
      if (n) assert.ok(Math.abs(n.y - s.y) >= G.sameRow, `${id}: two glints in a row`);
    }
  }
});

test('AB3: the quay basin of Salzküste has four round corners, Hafenfestung none (its basin opens to the path)', () => {
  const salz = quayCorners(getMap('salzkueste'));
  assert.deepEqual(salz.map((o) => `${o.px},${o.py}`).sort(), ['10,15', '10,6', '28,15', '28,6']);
  for (const o of salz) assert.ok(Math.abs(o.nx) === 1 && Math.abs(o.ny) === 1);
  assert.equal(quayCorners(getMap('hafenfestung')).length, 0);
  const Q = THEME.coastArt.quayShade;
  assert.ok(Q.lineAt > Q.w, 'the water line lies in front of the shadow');
});

test('AB4: barges – one per 8 quay edges, at most 3, on water, a tile clear of path and bridge, parallel to the quay', async () => {
  const { bargeSpots } = await import('../src/seaview.js');
  const { shoreEdges } = await import('../src/biomeview.js');
  const B = THEME.coastArt.barge;
  for (const id of COAST) {
    const map = getMap(id);
    const list = bargeSpots(map);
    assert.ok(list.length <= Math.min(B.max, Math.floor(shoreEdges(map).quay.length / B.per)), id);
    for (const b of list) {
      const c = Math.floor(b.x);
      const r = Math.floor(b.y);
      assert.equal(map.terrainAt(c, r), TERRAIN.water, `${id}: barge on water`);
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const t = map.terrainAt(c + dc, r + dr);
        assert.ok(t !== TERRAIN.path && t !== TERRAIN.bridge, `${id}: barge next to path or bridge`);
      }
      assert.ok(b.tx * b.nx + b.ty * b.ny === 0, 'parallel to the quay');
    }
  }
  assert.equal(bargeSpots(getMap('salzkueste')).length, 3);
});
