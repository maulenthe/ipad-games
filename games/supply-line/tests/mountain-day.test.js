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

// ART AF2 + AF3: rock heads on the domes, dwarf pines and boulders on free ground (scenery pieces: a building hides them).
test('AF2/AF3: land pieces only on mountain maps by day, within the limits of ART AF3', async () => {
  const { sceneryOf } = await import('../src/sceneryview.js');
  const { domeSpots, pineCrowns, headBlocks } = await import('../src/mountainview.js');
  const { CONFIG } = await import('../src/config.js');
  const A = THEME.mountainArt.land;
  for (const id of Object.keys(CONFIG.maps)) {
    const m = getMap(id);
    const land = sceneryOf(m).filter((p) => p.wild);
    if (m.look !== 'mountainDay') { assert.equal(land.length, 0, `${id}: no mountain pieces`); continue; }
    const pines = land.filter((p) => p.kind === 'latsche');
    const rocks = land.filter((p) => p.kind === 'boulder');
    assert.ok(pines.length >= 3 && pines.length <= A.groups, `${id}: ${pines.length} pine groups`);
    assert.ok(rocks.reduce((s, p) => s + p.n, 0) <= A.boulders, `${id}: boulders`);
    const free = m.cols * m.rows;
    const crownArea = pines.reduce((s, p) => s + pineCrowns(0, 0, 1, p).reduce((a, [, , r]) => a + Math.PI * r * r, 0), 0);
    assert.ok(crownArea / free <= 0.10, `${id}: pines ≤ 10 % of the land`);
    for (const p of land) {
      if (p.kind === 'rockhead') continue;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) assert.notEqual(m.terrainAt(p.col + dc, p.row + dr), TERRAIN.forest, `${id}: ${p.kind} at a forest`);
      }
      assert.ok(Math.abs(p.col + 1 - (m.hq.col + 1)) > A.hqGap || Math.abs(p.row + 1 - (m.hq.row + 1)) > A.hqGap, `${id}: near the HQ`);
    }
    for (const p of pines) {
      assert.ok(p.n >= 2 && p.n <= 9);
      for (const [x, y, r] of pineCrowns(0, 0, 1, p)) {
        assert.ok(r * 2 >= 0.26 && r * 2 <= 0.38, 'crown Ø 0.26–0.38 (forest ≥ 0.45)');
        assert.ok(Math.hypot(x - 0.5 - p.dx, y - 0.5 - p.dy) <= 1.2, 'a tight group');
      }
      for (const q of pines) {
        if (q !== p) assert.ok(Math.hypot(q.col + q.dx - p.col - p.dx, q.row + q.dy - p.row - p.dy) >= A.groupGap - 1e-9, `${id}: groups apart`);
      }
    }
    const domes = domeSpots(m, THEME.biomes.mountainDay.feature);
    assert.equal(land.filter((p) => p.kind === 'rockhead').length, domes.length, `${id}: a rock head on every dome`);
    for (const p of land.filter((q) => q.kind === 'rockhead')) {
      const pts = headBlocks(0, 0, 1, p).flat();
      const xs = pts.map(([x]) => x);
      const ys = pts.map(([, y]) => y);
      assert.ok(Math.max(...xs) - Math.min(...xs) <= 0.85 && Math.max(...ys) - Math.min(...ys) <= 0.85, 'Ø ≤ 0.8 tiles');
    }
  }
  // the Bergpass: the foot of the slope gets pines (cols 11–14 west of the slope), the massif one in front of it
  const berg = sceneryOf(map).filter((p) => p.kind === 'latsche');
  assert.ok(berg.some((p) => p.col + 0.5 + p.dx >= c0 - 4 && p.col + 0.5 + p.dx <= c0 - 1 && p.row < r0 + h), 'pines at the foot');
  const { landmarkOf } = await import('../src/sim/landmark.js');
  const mk = landmarkOf(map);
  assert.ok(berg.some((p) => p.row === mk.row + mk.h + 1), 'pines in front of the massif');
});

test('AF2: the domes by day have their roundness (light 0.16, shade 0.18)', () => {
  const f = THEME.biomes.mountainDay.feature;
  assert.equal(f.light, 'rgba(255,255,255,0.16)');
  assert.equal(f.shade, 'rgba(30,40,45,0.18)');
});
