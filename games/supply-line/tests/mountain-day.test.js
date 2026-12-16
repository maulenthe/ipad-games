// ART AF „Gebirge bei Tag“ (Art 15.12.): the Bergpass slope is a rock edge with scree (AF1), the massif stands in the
// land (AF4). Geometry and colours without a DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawSlopes } from '../src/slopeview.js';
import { edgeBlocks, edgeWander, screeBand, gullies } from '../src/mountainview.js';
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
  const blocks = edgeBlocks(map, h, at, [0, 1], T, { ...H.rock, row2: null }); // the top row (AJ2 adds a second one)
  assert.ok(blocks.length >= (h / H.rock.every) * 0.7 && blocks.length <= (h / H.rock.every) * 1.3, `${blocks.length} blocks`);
  for (const b of blocks) {
    const xs = b.map(([x]) => x);
    const top = (c0 + w - edgeWander((b.reduce((s, [, y]) => s + y, 0) / b.length) / T - r0, H.rock)) * T; // the wandering edge
    assert.ok(Math.max(...xs) > top && Math.max(...xs) <= top + 0.2 * T, 'juts onto the plateau');
    assert.ok(Math.min(...xs) >= top - 0.5 * T, 'stays at the edge');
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
  assert.deepEqual(fills, [H.plateau.color, H.scree.color, H.rock.shadow, H.rock.fill], 'the stone lip of the wandering edge, then scree and rock');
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

/** CIE L*, a*, b* hue angle (°) of '#rrggbb' (D65). */
const hue = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [16, 8, 0].map((s) => f(((n >> s) & 255) / 255));
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const k = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return (Math.atan2(200 * (k(Y) - k(Z)), 500 * (k(X) - k(Y))) * 180) / Math.PI;
};

/** A canvas stand-in that records fillRect boxes (with their fill style) and arc counts. */
function recorder() {
  const rects = [];
  let arcs = 0;
  const ctx = new Proxy({}, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'createLinearGradient') return () => ({ stops: [], addColorStop(at, c) { this.stops.push([at, c]); } });
      if (k === 'fillRect') return (x, y, w2, h2) => rects.push({ style: o.fillStyle, x, y, w: w2, h: h2 });
      if (k === 'arc') return () => { arcs++; };
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  return { ctx, rects, arcs: () => arcs };
}

// ART AJ (Art 16.12.): „Grünes Tal, steinerne Höhe“ – the plateau is stone, the slope a ramp between the colours.
test('AJ1: the plateau is stone heath – valley −2 … −4 L*, hue ≥ 18° away; from the edge to the map border, fading in the south', async () => {
  const { drawPlateau } = await import('../src/slopeview.js');
  const D = biomeOf(map.look);
  const P = H.plateau;
  const dL = Lstar(P.color) - Lstar(D.ground); // Grenze AJ (Art 16.12., 19:37): a little darker, never lighter
  assert.ok(dL <= -2 && dL >= -4, `plateau ${dL.toFixed(1)} L* against the valley`);
  const dh = Math.abs(hue(P.color) - hue(D.ground));
  assert.ok(dh >= 18, `hue ${dh.toFixed(1)}°`);
  const { ctx, rects, arcs } = recorder();
  drawPlateau(ctx, map, T);
  const [stone, fade] = rects;
  assert.equal(stone.style, P.color);
  assert.deepEqual([stone.x, stone.y, stone.x + stone.w, stone.y + stone.h], [(c0 + w) * T, 0, map.cols * T, (r0 + h) * T], 'col ≥ 19, rows 0–15');
  assert.deepEqual([fade.x, fade.y, fade.x + fade.w, fade.y + fade.h], [c0 * T, (r0 + h) * T, map.cols * T, (r0 + h + P.fade) * T], 'rows 16–18 east of col 15');
  assert.equal(rects.length, 2, 'the north end lies on the map border: no fade there');
  const tiles = (map.cols - c0 - w) * h;
  const grit = arcs();
  assert.ok(grit >= tiles * 0.8 / P.grit.per && grit <= tiles * 1.4 / P.grit.per, `${grit} grit dots on ${tiles} tiles`);
  assert.ok((grit * Math.PI * (P.grit.d[1] / 2) ** 2) / tiles <= 0.04, 'grit ≤ 4 % of the plateau');
});

test('AJ2: the face ramps from the edge colour to the valley; a second, shorter row of rocks lies downhill', () => {
  const D = biomeOf(map.look);
  const dFace = Lstar(H.face) - Lstar(D.ground);
  assert.ok(dFace <= -3 && dFace >= -6, `face ${dFace.toFixed(1)}`);
  const blocks = edgeBlocks(map, h, at, [0, 1], T, H.rock);
  const top = (c0 + w) * T;
  const edge = (b) => top - edgeWander((b.reduce((s2, [, y]) => s2 + y, 0) / b.length) / T - r0, H.rock) * T; // wandering
  const low = blocks.filter((b) => Math.max(...b.map(([x]) => x)) <= edge(b));
  assert.ok(low.length >= blocks.length / 4 && low.length < blocks.length / 2, `${low.length} of ${blocks.length} blocks in the second row`);
  for (const b of low) assert.ok(Math.min(...b.map(([x]) => x)) >= edge(b) - (H.rock.row2.down + 0.4) * T, 'just under the edge');
  const { ctx, rects } = recorder();
  drawSlopes(ctx, map, T);
  const shades = rects.filter((r) => r.style?.stops?.[0]?.[1] === H.shade.color);
  assert.ok(shades.length >= h / H.rock.lipStep, 'a shadow band under the edge, in pieces along it');
  for (const s of shades) {
    const e = edgeWander((s.y + s.h / 2) / T - r0, H.rock);
    assert.ok(Math.abs(s.w - H.shade.w * T) < 1e-6 && Math.abs(s.x - (top - (e + H.shade.w) * T)) < 0.1 * T, 'downhill (west) of the wandering edge');
  }
});

// Art 16.12., 19:37 (Bergpass rest AJ, POLISH): „Mauer, nicht Stufe“ – the edge must not stand in one column.
test('AJ rest: the rock edge wanders ±0.2 tiles along its length (a grown edge, not a wall)', () => {
  const shifts = Array.from({ length: h * 10 }, (_, i) => edgeWander(i / 10, H.rock));
  assert.ok(Math.max(...shifts.map(Math.abs)) <= H.rock.wander + 1e-9, 'never more than the wander');
  assert.ok(Math.max(...shifts) - Math.min(...shifts) >= H.rock.wander, `spread ${(Math.max(...shifts) - Math.min(...shifts)).toFixed(2)} tiles`);
  for (let i = 1; i < shifts.length; i++) assert.ok(Math.abs(shifts[i] - shifts[i - 1]) < 0.1, 'eased, no jumps');
  const blocks = edgeBlocks(map, h, at, [0, 1], T, { ...H.rock, row2: null });
  const outer = blocks.map((b) => Math.max(...b.map(([x]) => x)));
  assert.ok(Math.max(...outer) - Math.min(...outer) >= 0.25 * T, 'the outer rock line is not straight');
  for (const k of ['len', 'depth']) assert.ok(H.rock[k][0] >= 0.25 && H.rock[k][1] <= 0.4, `blocks 0.25–0.4 tiles (${k})`);
});

test('AJ3: the domes are cardboard layers – at most 4, the top ≤ ground + 6 L*, no contour line', () => {
  const f = THEME.biomes.mountainDay.feature;
  assert.equal(f.line, null);
  assert.ok(f.rings <= 4);
  const a = Number(f.layer.match(/[\d.]+\)$/)[0].slice(0, -1));
  const D = biomeOf(map.look);
  const top = D.ground.slice(1).match(/../g).map((x) => parseInt(x, 16)).map((c) => Math.round(255 - (255 - c) * (1 - a) ** f.rings));
  const dL = Lstar(`#${top.map((c) => c.toString(16).padStart(2, '0')).join('')}`) - Lstar(D.ground);
  assert.ok(dL > 2 && dL <= 6, `top layer +${dL.toFixed(1)} L*`);
});
