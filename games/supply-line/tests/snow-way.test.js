// ART AM „Der Weg der Gegner ist eine Schlittenbahn im Schnee“ (Art 17.12.): chapter III by day – clay, rime, grit and
// two deep runner tracks (AM1, values only), the snow band as a wall with a blue shadow and clods (AM2, terrain cache).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME, biomeOf } from '../src/theme.js';
import { getMap, gatesOf, TERRAIN } from '../src/sim/map.js';
import { gravelGrains, snowWallParts } from '../src/terrainview.js';
import { offsetLine } from '../src/winterview.js';

const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lum = (hex) => rgb(hex).map(lin).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
const lstar = (hex) => { const Y = lum(hex); return Y > 216 / 24389 ? 116 * Math.cbrt(Y) - 16 : (24389 / 27) * Y; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (a, b, t) => '#' + rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * t).toString(16).padStart(2, '0')).join('');

const D = biomeOf('winterDay');
const G = D.gravel;
const chapterThree = CONFIG.dayPlate.filter((id) => getMap(id).look === 'winterDay');
const segsOf = (map) => map.lines.flatMap((pts) => pts.slice(1).map((p, i) => [...pts[i], ...p]));
const distTo = (segs, x, y) => Math.min(...segs.map(([x0, y0, x1, y1]) => {
  const dx = x1 - x0; const dy = y1 - y0;
  const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - x0 - dx * t, y - y0 - dy * t);
}));

test('AM1: the sledge way – path ±2 L* against the grey band with all grains, Q2 holds, rime small, tracks darker', () => {
  assert.ok(chapterThree.length >= 4, chapterThree.join());
  assert.ok(!chapterThree.includes('polarnacht') && biomeOf('winter').gravel === undefined, 'Polarnacht stays night');
  const T = CONFIG.world.tile;
  const area = (d) => Math.PI * (d / 2) ** 2;
  const mean = (G.size[0] + G.size[1]) / 2;
  assert.ok(G.size[1] <= 2, 'rime ≤ 2 px (larger reads as a hit)');
  assert.ok((G.nLight * area(mean)) / (0.82 * T * T) <= 0.04, 'rime ≤ 4 % of the path');
  const withGrains = mix(mix(D.path, G.light, (G.nLight * area(mean) * G.lightA) / (0.82 * T * T)), G.dark, (G.nDark * area(mean) * G.darkA) / (0.82 * T * T));
  assert.ok(Math.abs(lstar(withGrains) - lstar('#4a413b')) <= 2, 'path brightness ±2 L* against v0.370');
  assert.ok(contrast(D.ground, D.path) >= 3.5, 'ground : path ≥ 3.5 : 1 (Q2)');
  assert.ok(contrast(THEME.enemies.runner.body, D.path) >= 2.5, 'runner : path ≥ 2.5 : 1 (Q2)');
  const K = G.tracks;
  const groove = mix(mix(D.path, K.color, K.alpha), mix(D.path, K.lip.color, K.lip.alpha), K.lip.shift / (K.width + K.lip.shift));
  assert.ok(lstar(groove) < lstar(D.path), 'a groove with its rime lip is never lighter than the path');
  assert.ok(K.lip.shift <= 2, 'rime lip ≤ 2 px (larger reads as a hit)');
  const withRuts = mix(withGrains, groove, (2 * (K.width + K.lip.shift)) / (0.82 * T));
  assert.ok(Math.abs(lstar(withRuts) - lstar('#4a413b')) <= 2, `path with grooves ±2 L* against v0.370: ${lstar(withRuts).toFixed(1)}`);
  assert.equal(G.curb, undefined, 'the edge stays the snow band');
  for (const id of chapterThree) {
    const map = getMap(id);
    for (const k of gravelGrains(map, G)) assert.equal(map.terrainAt(Math.floor(k.x), Math.floor(k.y)), TERRAIN.path, `${id}: grain off the path`);
  }
});

test('AM2: shadow only on top and left edges, clods never on the walking surface, at a gate, over water or a bridge', () => {
  const A = G.wall;
  assert.ok(A.shadowW <= 0.08, 'shadow band ≤ 0.08 tiles');
  for (const id of chapterThree) {
    const map = getMap(id);
    const segs = segsOf(map);
    const { edge, shade, clods } = snowWallParts(map, A);
    assert.ok(edge.length > 200 && shade.length > 50 && clods.length > 20, `${id}: ${edge.length}/${shade.length}/${clods.length}`);
    for (const s of shade) assert.ok(s.nx + s.ny < 0, `${id}: shadow on a bottom or right edge`);
    for (const s of clods) {
      assert.ok(distTo(segs, s.x, s.y) >= 0.40, `${id}: a clod on the walking surface`);
      assert.ok(distTo(segs, s.x + s.nx * s.r, s.y + s.ny * s.r) > 0.41, `${id}: a clod bulges into the path`);
      assert.ok(gatesOf(map).every((g) => Math.hypot(g.x - s.x, g.y - s.y) >= A.gateGap), `${id}: a clod at a gate`);
      const t = map.terrainAt(Math.floor(s.x), Math.floor(s.y));
      assert.ok(t !== TERRAIN.water && t !== TERRAIN.bridge, `${id}: a clod over water`);
      assert.ok(s.r * 2 >= A.clod.d[0] - 1e-9 && s.r * 2 <= A.clod.d[1] + 1e-9, `${id}: clod size`);
    }
  }
});

test('AM (QA 17.12.): the grooves run at ±off beside the way, also around corners', () => {
  const pts = [[1.5, 1.5], [5.5, 1.5], [5.5, 6.5], [9.5, 10.5]];
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9;
  const L = offsetLine(pts, 0.2);
  assert.ok(near(L[0], [1.5, 1.7]) && near(L[1], [5.3, 1.7]), JSON.stringify(L));
  // Every point sits 0.2 from the (endless) line of its incoming and outgoing segment – also the mitred outer corner.
  const lineDist = (p, a, b) => Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (const [i, p] of L.entries()) {
    if (i > 0) assert.ok(Math.abs(lineDist(p, pts[i - 1], pts[i]) - 0.2) < 1e-9, `point ${i} in`);
    if (i < pts.length - 1) assert.ok(Math.abs(lineDist(p, pts[i], pts[i + 1]) - 0.2) < 1e-9, `point ${i} out`);
  }
  assert.ok(offsetLine(pts, -0.2).every((p, i) => near([(p[0] + L[i][0]) / 2, (p[1] + L[i][1]) / 2], pts[i])), 'both sides mirror');
});
