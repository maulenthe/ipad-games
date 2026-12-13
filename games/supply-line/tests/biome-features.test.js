// ART B2 (Art 04.12.): Küste und Gebirge erkennbar – three features per biome at the edge of the field.
// Coast: beach with surf or quay wall, quiet waves (≤ waveMax at once), lighthouse in the water. Mountain: ridge,
// fences, a peak in a corner that is no build field. Chapter I (coal) has no landmark.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME } from '../src/theme.js';
import { getMap, TERRAIN, gatesOf } from '../src/sim/map.js';
import { landmarkOf, onLandmark } from '../src/sim/landmark.js';
import { shoreEdges, waveSpots, activeWaves, waterDepth } from '../src/biomeview.js';
import { createState } from '../src/sim/state.js';
import { checkPlacement } from '../src/sim/buildings.js';

test('every coast map with water has a lighthouse in the water, away from paths and gates', () => {
  for (const id of ['salzkueste', 'hafenfestung']) {
    const map = getMap(id);
    const m = landmarkOf(map);
    assert.equal(m?.kind, 'lighthouse', id);
    assert.equal(map.terrainAt(m.col, m.row), TERRAIN.water, id);
    const beam = THEME.coastArt.beam.length;
    for (const g of gatesOf(map)) {
      assert.ok(Math.hypot(g.x - (m.col + 0.5), g.y - (m.row + 0.5)) > beam + CONFIG.netLight.gateRadius, `${id}: beam reaches a gate`);
    }
  }
});

test('mountain maps have a peak in a corner on free ground; coal maps have no landmark', () => {
  for (const id of ['bergpass', 'ausgeschoepft']) {
    const map = getMap(id);
    const m = landmarkOf(map);
    assert.equal(m?.kind, 'peak', id);
    const I = CONFIG.landmark.inset;
    const near = (a, edge) => Math.abs(a - edge) <= I;
    assert.ok((near(m.col, 0) || near(m.col + m.w, map.cols)) && (near(m.row, 0) || near(m.row + m.h, map.rows)), `${id}: corner`);
    assert.ok(m.row >= 1 && m.row + m.h <= map.rows / 2, `${id}: top half, not flush under the top bar (QA-Spaß 04.12.)`);
    for (let r = m.row; r < m.row + m.h; r++) for (let c = m.col; c < m.col + m.w; c++) assert.equal(map.terrainAt(c, r), TERRAIN.ground, id);
  }
  for (const id of CONFIG.campaign.order.slice(0, 5)) assert.equal(landmarkOf(getMap(id)), null, id);
});

test('the peak is no build field, the tile next to it is', () => {
  const s = createState(1, 'bergpass', 'normal', 'campaign');
  const m = landmarkOf(getMap('bergpass'));
  assert.ok(onLandmark(getMap('bergpass'), m.col + 1, m.row + 1));
  const r = checkPlacement(s, 'sawmill', m.col, m.row);
  assert.equal(r.ok, false);
  assert.match(r.reason, /Gipfel|peak/);
  assert.equal(onLandmark(getMap('bergpass'), m.col - 1, m.row), false);
});

test('coast water is shallow at the land and deep in the open sea (QA-Spaß 04.12.)', () => {
  const map = getMap('salzkueste');
  const d = waterDepth(map);
  const max = THEME.coastArt.depth.length;
  let shallow = 0;
  let deep = 0;
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      const k = d[r * map.cols + c];
      if (map.terrainAt(c, r) !== TERRAIN.water) { assert.equal(k, 0); continue; }
      assert.ok(k >= 1 && k <= max);
      if (k === 1) shallow += 1;
      if (k === max) deep += 1;
    }
  }
  assert.ok(shallow > 0 && deep > 0, `shallow ${shallow}, deep ${deep}`);
});

test('shore: open sea gets a beach, harbour basins (quays) a quay wall', () => {
  const salz = shoreEdges(getMap('salzkueste'));
  assert.ok(salz.beach.length >= 20, `beach ${salz.beach.length}`);
  assert.ok(salz.quay.length >= 8, `quay ${salz.quay.length}`);
  const hafen = shoreEdges(getMap('hafenfestung'));
  assert.ok(hafen.quay.length >= 8 && hafen.beach.length >= 10, `${hafen.quay.length}/${hafen.beach.length}`);
  for (const e of [...salz.beach, ...salz.quay]) {
    // The normal points into the water tile the edge belongs to.
    assert.equal(Math.abs(e.nx) + Math.abs(e.ny), 1);
    assert.equal(getMap('salzkueste').terrainAt(e.col, e.row), TERRAIN.water);
  }
});

test('waves: one spot per 4 × 4 block of open water, never more than waveMax at once', () => {
  for (const id of ['salzkueste', 'hafenfestung']) {
    const spots = waveSpots(getMap(id));
    let most = 0;
    for (let t = 0; t < spots.cycle * 2; t += 0.1) most = Math.max(most, activeWaves(spots, t).length);
    assert.ok(most <= CONFIG.anim.biome.waveMax, `${id}: ${most}`);
    if (id === 'salzkueste') assert.ok(spots.list.length >= 4 && most >= 1, id);
  }
});

test('features take at most 8 % of the tiles (peak, lighthouse)', () => {
  for (const id of CONFIG.campaign.order) {
    const map = getMap(id);
    const m = landmarkOf(map);
    if (!m) continue;
    assert.ok((m.w * m.h) / (map.cols * map.rows) <= 0.08, id);
  }
});

// ART U3 „Das Massiv“ (Art 09.12.): the peak has two smaller neighbours, raised (behind); all of it on the peak's tiles.
test('the massif draws three peaks, the neighbours smaller and higher, all on the peak tiles', async () => {
  const { drawBiomeStatic } = await import('../src/biomeview.js');
  const { landmarkOf } = await import('../src/sim/landmark.js');
  const { getMap } = await import('../src/sim/map.js');
  const map = getMap('bergpass');
  const m = landmarkOf(map);
  const T = 40;
  const pts = [];
  const shapes = [];
  const ctx = new Proxy({}, {
    get(o, k) {
      if (k in o) return o[k];
      if (k === 'beginPath') return () => shapes.push([]);
      if (k === 'moveTo' || k === 'lineTo') return (x, y) => { shapes.at(-1).push([x, y]); pts.push([x, y]); };
      return () => {};
    },
    set(o, k, v) { o[k] = v; return true; },
  });
  drawBiomeStatic(ctx, map, T);
  for (const [x, y] of pts) {
    assert.ok(x >= m.col * T - 1e-6 && x <= (m.col + m.w) * T + 1e-6, `x ${x / T}`);
    assert.ok(y >= m.row * T - 1e-6 && y <= (m.row + m.h) * T + 1e-6, `y ${y / T}`);
  }
  // the first rock face of each peak is its outline (6 points): left neighbour, right neighbour, main peak
  const outlines = shapes.filter((s) => s.length === 6);
  assert.equal(outlines.length, 3);
  const box = (s) => ({ w: Math.max(...s.map((p) => p[0])) - Math.min(...s.map((p) => p[0])), top: Math.min(...s.map((p) => p[1])), bottom: Math.max(...s.map((p) => p[1])) });
  const [left, right, main] = outlines.map(box);
  assert.ok(left.w < main.w && right.w < left.w, 'neighbours 60 % and 45 %');
  assert.ok(left.bottom < main.bottom && right.bottom < main.bottom, 'neighbours stand behind (higher)');
});
