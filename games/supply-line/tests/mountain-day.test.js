// ART AF „Gebirge bei Tag“ (Art 15.12.): the Bergpass slope is a rock edge with scree (AF1), the massif stands in the
// land (AF4). Geometry and colours without a DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawSlopes } from '../src/slopeview.js';
import { edgeBlocks, screeBand, gullies } from '../src/mountainview.js';
import { THEME, biomeOf } from '../src/theme.js';
import { getMap, TERRAIN } from '../src/sim/map.js';

const map = getMap('bergpass');
const H = THEME.slopeArtDay;
const T = 48;
const [c0, r0, w, h] = map.slopes[0];
// Bergpass: the slope falls west; u = tiles down from the top edge (east side of col 18), v = tiles along it (rows)
const at = (u, v) => [c0 + w - u, r0 + v];

/** CIE L* of '#rrggbb'. */
const Lstar = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const Y = [16, 8, 0].map((s) => f(((n >> s) & 255) / 255)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y;
};

test('AF colours: face Boden −3 … −6 L*, rock edge L* 55–62 (lighter than the path), massif L* ≥ 45', () => {
  assert.equal(map.day, true);
  const D = biomeOf(map.look);
  const dFace = Lstar(H.face) - Lstar(D.ground);
  assert.ok(dFace <= -3 && dFace >= -6, `face ${dFace.toFixed(1)}`);
  const rock = Lstar(H.rock.fill);
  assert.ok(rock >= 55 && rock <= 62, `rock ${rock.toFixed(1)}`);
  assert.ok(rock > Lstar(D.path) + 15, 'the rock edge is lighter than the path');
  for (const c of THEME.mountainArt.day.peak) assert.ok(Lstar(c) >= 45, `massif ${c}`);
  for (const c of [H.scree.color, H.rock.fill]) assert.ok(Lstar(c) < Lstar(D.ground), `${c} darker than the ground`);
});

test('AF1: a chain of rock blocks on the top edge – no fixed step, jutting a little onto the plateau', () => {
  const blocks = edgeBlocks(map, h, at, [0, 1], T, H.rock);
  assert.ok(blocks.length >= (h / H.rock.every) * 0.7 && blocks.length <= (h / H.rock.every) * 1.3, `${blocks.length} blocks`);
  const top = (c0 + w) * T;
  for (const b of blocks) {
    const xs = b.map(([x]) => x);
    assert.ok(Math.max(...xs) > top && Math.max(...xs) <= top + 0.2 * T, 'juts onto the plateau');
    assert.ok(Math.min(...xs) >= top - 0.4 * T, 'stays at the edge');
  }
  // no grid: no 8 gaps in a row (> 3 tiles at 0.4) of the same size
  const ys = blocks.map((b) => b.reduce((s, [, y]) => s + y, 0) / b.length);
  const gaps = ys.slice(1).map((y, i) => Math.round((y - ys[i]) / T * 20));
  let run = 1;
  for (let i = 1; i < gaps.length; i++) { run = gaps[i] === gaps[i - 1] ? run + 1 : 1; assert.ok(run < 8, 'a row of equal gaps'); }
});

test('AF1: scree under the edge – thinner downhill, ≤ 15 % of the slope, never on the path', () => {
  const stones = screeBand(map, h, at, T, H.scree, 21);
  assert.ok(stones.length > h * 3, `${stones.length} stones`);
  const top = (c0 + w) * T;
  let upper = 0;
  let lower = 0;
  let area = 0;
  for (const [x, y, r] of stones) {
    const u = (top - x) / T;
    assert.ok(u >= 0 && u <= H.scree.depth, 'only in the top 1.5 tiles');
    assert.notEqual(map.terrainAt(Math.floor(x / T), Math.floor(y / T)), TERRAIN.path);
    if (u < H.scree.depth / 2) upper++; else lower++;
    area += Math.PI * r * r;
  }
  assert.ok(upper > lower * 1.5, `upper ${upper}, lower ${lower}`);
  assert.ok(area / (w * h * T * T) <= 0.15, 'stones cover ≤ 15 %');
  assert.ok(gullies(map, h, at, T, H.gully).length >= Math.floor(h / H.gully.every / 1.4), 'gullies along the edge');
});

test('AF1: by day no wedges – face, gullies, scree, rock', () => {
  const fills = [];
  const ctx = new Proxy({}, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'createLinearGradient') return () => ({ addColorStop() {} });
      if (k === 'fill') return () => fills.push(o.fillStyle);
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  drawSlopes(ctx, map, T);
  assert.ok(!fills.includes(H.color), 'no wedge');
  assert.deepEqual(fills, [H.scree.color, H.rock.shadow, H.rock.fill]);
});

test('AF4: the massif by day – light faces, a scree fan at its foot (1 tile, inside the block width)', async () => {
  const { drawBiomeStatic } = await import('../src/biomeview.js');
  const { landmarkOf } = await import('../src/sim/landmark.js');
  const m = landmarkOf(map);
  const fills = [];
  const arcs = [];
  const ctx = new Proxy({}, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'fill') return () => fills.push(o.fillStyle);
      if (k === 'arc') return (x, y, r) => arcs.push([x, y, r]);
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  drawBiomeStatic(ctx, map, T);
  const D = THEME.mountainArt.day;
  for (const c of D.peak) assert.ok(fills.includes(c), `face ${c}`);
  assert.ok(!THEME.mountainArt.peak.some((c) => fills.includes(c)), 'no night rock by day');
  assert.ok(arcs.length >= 6, `${arcs.length} stones`);
  const foot = (m.row + m.h) * T;
  for (const [x, y] of arcs) {
    assert.ok(y >= foot - 0.1 * T && y <= foot + D.fan.depth * T, 'at the foot, 1 tile deep');
    assert.ok(x >= m.col * T && x <= (m.col + m.w) * T, 'inside the block width');
  }
});
