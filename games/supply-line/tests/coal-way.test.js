// ART AL „Der Weg der Gegner wird ein Kohleweg“ (Art 17.12.): chapter I by day – clods, coal dust, two wheel tracks and
// a grass curb (AL1, values only), grass tufts on both edges (AL2, terrain cache).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME, biomeOf } from '../src/theme.js';
import { getMap, gatesOf, TERRAIN } from '../src/sim/map.js';
import { gravelGrains, tuftSpots } from '../src/terrainview.js';

const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lum = (hex) => rgb(hex).map(lin).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
const lstar = (hex) => { const Y = lum(hex); return Y > 216 / 24389 ? 116 * Math.cbrt(Y) - 16 : (24389 / 27) * Y; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (a, b, t) => '#' + rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * t).toString(16).padStart(2, '0')).join('');

const D = biomeOf('day');
const G = D.gravel;
const chapterOne = CONFIG.dayPlate.filter((id) => getMap(id).look === 'day');

test('AL1: the coal way – path ±2 L* with all grains, Q2 holds, dust never a deposit, tracks darker, narrow curb', () => {
  assert.deepEqual([...chapterOne].sort(), ['eisenkessel', 'kohlental', 'kupferschlucht', 'messingkueste', 'rostfluss']);
  assert.equal(D.path, '#54402b', 'the path colour stays');
  const T = CONFIG.world.tile;
  const area = (d) => Math.PI * (d / 2) ** 2;
  const mean = (G.size[0] + G.size[1]) / 2;
  const share = ((G.nLight + G.nDark) * area(mean)) / (0.82 * T * T);
  assert.ok(share <= 0.06, `grains ${(share * 100).toFixed(1)} % of the path ≤ 6 %`);
  const withGrains = mix(mix(D.path, G.light, (G.nLight * area(mean) * G.lightA) / (0.82 * T * T)), G.dark, (G.nDark * area(mean) * G.darkA) / (0.82 * T * T));
  assert.ok(Math.abs(lstar(withGrains) - lstar(D.path)) <= 2, 'path brightness ±2 L*');
  assert.ok(contrast(D.ground, D.path) >= 3.5, 'ground : path ≥ 3.5 : 1 (Q2)');
  assert.ok(contrast(THEME.enemies.runner.body, D.path) >= 2.5, 'runner : path ≥ 2.5 : 1 (Q2)');
  assert.ok(G.size[1] <= 2.5, 'coal dust ≤ 2.5 px');
  assert.ok(lstar(mix(D.path, G.tracks.color, G.tracks.alpha)) < lstar(D.path), 'tracks never lighter than the path');
  assert.ok(G.curbW <= 0.08, 'grass curb ≤ 0.08 tiles');
  for (const id of chapterOne) {
    const map = getMap(id);
    for (const k of gravelGrains(map, G)) assert.equal(map.terrainAt(Math.floor(k.x), Math.floor(k.y)), TERRAIN.path, `${id}: grain off the path`);
  }
});

test('AL2: tufts on the curb of every chapter I map – never on a path, at a gate, over water or on a bridge', () => {
  const A = G.tuft;
  assert.equal(THEME.biomes.coastDay.gravel.tuft, undefined, 'chapter II keeps its stone curb');
  for (const id of chapterOne) {
    const map = getMap(id);
    const spots = tuftSpots(map, G);
    assert.ok(spots.length > 100, `${id}: ${spots.length} tufts`);
    const segs = [];
    for (const pts of map.lines) for (let i = 1; i < pts.length; i++) segs.push([...pts[i - 1], ...pts[i]]);
    const dist = (x, y) => Math.min(...segs.map(([x0, y0, x1, y1]) => {
      const dx = x1 - x0; const dy = y1 - y0;
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - x0 - dx * t, y - y0 - dy * t);
    }));
    for (const s of spots) {
      assert.ok(dist(s.x, s.y) >= 0.41, `${id}: a tuft foot on the walking surface`);
      assert.ok(dist(s.x + s.nx * A.len, s.y + s.ny * A.len) > dist(s.x, s.y), `${id}: a tuft points into the path`);
      assert.ok(gatesOf(map).every((g) => Math.hypot(g.x - s.x, g.y - s.y) >= A.gateGap), `${id}: a tuft at a gate`);
      const t = map.terrainAt(Math.floor(s.x), Math.floor(s.y));
      assert.ok(t !== TERRAIN.water && t !== TERRAIN.bridge, `${id}: a tuft over water`);
    }
    assert.ok(new Set(spots.map((s) => (s.x + s.y).toFixed(2))).size > spots.length * 0.5, `${id}: never on a grid`);
  }
});

test('POLISH Art 17.12.: tufts are no seam – wider and uneven gaps, length and fan vary per tuft, some have 2 strokes', () => {
  const A = G.tuft;
  assert.deepEqual(A.gap, [0.8, 1.8]);
  assert.ok(A.lenMin >= 0.08 && A.len <= 0.14 && A.lenMin < A.len, 'length 0.08–0.14 tiles');
  assert.ok(A.fan[0] >= 20 && A.fan[1] <= 35 && A.fan[0] < A.fan[1], 'fan ±20–35°');
  assert.equal(A.pairEvery, 4);
  const spots = tuftSpots(getMap('kohlental'), G);
  const steps = new Set();
  for (let i = 1; i < spots.length; i++) {
    const d = Math.hypot(spots[i].x - spots[i - 1].x, spots[i].y - spots[i - 1].y);
    if (d < A.gap[1] + 0.01) steps.add(d.toFixed(1));
  }
  assert.ok(steps.size >= 6, `gaps along the path: ${[...steps].join(' ')}`);
});
