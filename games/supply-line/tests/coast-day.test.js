// ART AE „Küste bei Tag“ (Art 14.12.): chapter II by day – a gravel way (AE1), pastures behind dry-stone walls (AE2),
// marram grass on the shore (AE3) and the fortress at the gates of the Hafenfestung (AE4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { THEME, biomeOf } from '../src/theme.js';
import { getMap, gatesOf, TERRAIN } from '../src/sim/map.js';
import { pastureRects, marramSpots } from '../src/farmview.js';
import { gravelGrains, fortressParts } from '../src/terrainview.js';

const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lum = (hex) => rgb(hex).map(lin).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
const lstar = (hex) => { const Y = lum(hex); return Y > 216 / 24389 ? 116 * Math.cbrt(Y) - 16 : (24389 / 27) * Y; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mix = (a, b, t) => '#' + rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * t).toString(16).padStart(2, '0')).join('');

const chapterTwo = CONFIG.dayPlate.filter((id) => ['coastDay', 'mountainDay'].includes(getMap(id).look));
const coastMaps = chapterTwo.filter((id) => getMap(id).look === 'coastDay');
const RES = [TERRAIN.forest, TERRAIN.ore, TERRAIN.coal, TERRAIN.oil, TERRAIN.copper];

test('AE1: every chapter II day map has the gravel way', () => {
  assert.deepEqual(chapterTwo.sort(), ['ausgeschoepft', 'bergpass', 'hafenfestung', 'salzkueste', 'vorposten']);
  for (const id of chapterTwo) assert.ok(biomeOf(getMap(id).look).gravel, id);
  assert.equal(biomeOf('day').gravel.curb, '#7f9a58', 'chapter I: an earth way with a grass curb (ART AL1)');
  assert.equal(biomeOf('winterDay').gravel.curb, undefined, 'chapter III: a sledge way in the snow band, no curb (ART AM1)');
});

test('AE1: ≤ 10 grains per tile, within reach of the middle, path brightness ±3 L*, walkers stay readable', () => {
  const G = THEME.biomes.coastDay.gravel;
  assert.ok(G.nLight + G.nDark <= 10);
  for (const id of chapterTwo) {
    const map = getMap(id);
    const grains = gravelGrains(map, G);
    assert.ok(grains.length > 100, `${id}: grains`);
    const perTile = new Map();
    for (const k of grains) {
      const t = `${Math.floor(k.x)},${Math.floor(k.y)}`;
      perTile.set(t, (perTile.get(t) ?? 0) + 1);
      assert.equal(map.terrainAt(Math.floor(k.x), Math.floor(k.y)), TERRAIN.path, `${id}: a grain off the path`);
    }
    assert.ok(Math.max(...perTile.values()) <= 10, `${id}: ≤ 10 grains per tile`);
    assert.equal(new Set(grains.map((k) => `${(k.x % 1).toFixed(2)}`)).size > 50, true, `${id}: grains never on a grid`);
  }
  // mean colour of a path tile (0.82 tiles of a 48 px tile carry the path) with all grains mixed in
  const path = biomeOf('coastDay').path;
  const T = CONFIG.world.tile;
  const area = (d) => Math.PI * (d / 2) ** 2;
  const mean = (G.size[0] + G.size[1]) / 2;
  const tLight = (G.nLight * area(mean) * G.lightA) / (0.82 * T * T);
  const tDark = (G.nDark * area(mean) * G.darkA) / (0.82 * T * T);
  const withGrains = mix(mix(path, G.light, tLight), G.dark, tDark);
  assert.ok(Math.abs(lstar(withGrains) - lstar(path)) <= 3, 'path brightness ±3 L*');
  assert.ok(contrast(biomeOf('coastDay').ground, path) >= 3.5, 'ground : path ≥ 3.5 : 1 (Q2)');
  // a walker is its body inside a dark outline: one of both separates it from every grain tone (as drawn, with alpha) by
  // ≥ 2.5 : 1 – or at least as well as from the bare path (the beetle reads 2.1 : 1 there; a dark grain only helps it)
  for (const tone of [mix(path, G.light, G.lightA), mix(path, G.dark, G.darkA)]) {
    for (const k of ['runner', 'swarm', 'beetle', 'shield', 'healer']) { // the walkers of the day-plate check (Y)
      const c = Math.max(contrast(THEME.enemies[k].body, tone), contrast(THEME.outline, tone));
      const bare = Math.max(contrast(THEME.enemies[k].body, path), contrast(THEME.outline, path));
      assert.ok(c >= Math.min(2.5, bare), `${k} on ${tone}: ${c.toFixed(2)} (bare path ${bare.toFixed(2)})`);
    }
  }
});

test('AE2: pastures – ≤ 5 per coast map, ≥ 3 on Hafenfestung and Salzküste, never on path, resource or the HQ ring', () => {
  const P = THEME.biomes.coastDay.pasture;
  assert.equal(THEME.biomes.mountainDay.pasture, undefined, 'only the coast');
  assert.ok(lstar(P.tones[0].color) < lstar(THEME.biomes.coastDay.ground) - 1 && lstar(P.tones[0].color) > lstar(THEME.biomes.coastDay.ground) - 4, 'ground −3 L*');
  for (const c of [P.wall.light, P.wall.base, P.boulder.color, P.boulder.light, P.gate.post, P.gate.rail, P.tuft.color]) {
    assert.ok(lstar(c) < lstar(THEME.biomes.coastDay.ground), `${c} is not lighter than the ground`);
  }
  for (const id of coastMaps) {
    const map = getMap(id);
    const plots = pastureRects(map, P);
    assert.ok(plots.length <= P.max, id);
    if (id !== 'vorposten') assert.ok(plots.length >= 3, `${id}: ${plots.length} pastures`);
    let ground = 0;
    for (let r = 0; r < map.rows; r++) for (let c = 0; c < map.cols; c++) if (map.terrainAt(c, r) === TERRAIN.ground) ground++;
    assert.ok(plots.reduce((a, p) => a + p.w * p.h, 0) <= 0.35 * ground, `${id}: ≤ 35 % of the ground`);
    for (const p of plots) {
      assert.ok(p.hedges.length >= 1 && p.hedges.length <= 2, `${id}: a wall on 1–2 sides`);
      for (let r = p.row; r < p.row + Math.ceil(p.y + p.h - p.row); r++) {
        for (let c = p.col; c < p.col + Math.ceil(p.x + p.w - p.col); c++) {
          const t = map.terrainAt(c, r);
          assert.equal(t, TERRAIN.ground, `${id}: pasture on ${c},${r}`);
          assert.ok(!RES.includes(t));
          const dx = Math.max(map.hq.col - c, 0, c - (map.hq.col + 1));
          const dy = Math.max(map.hq.row - r, 0, r - (map.hq.row + 1));
          assert.ok(Math.max(dx, dy) > 3, `${id}: pasture in the HQ ring`);
        }
      }
      // ≥ 0.5 tiles from the drawn edge of the path (the path band is 0.82 of its tile: 0.09 inside each side)
      for (let r = 0; r < map.rows; r++) {
        for (let c = 0; c < map.cols; c++) {
          if (map.terrainAt(c, r) !== TERRAIN.path) continue;
          const gx = Math.max(c + 0.09 - (p.x + p.w), 0, p.x - (c + 0.91));
          const gy = Math.max(r + 0.09 - (p.y + p.h), 0, p.y - (r + 0.91));
          assert.ok(Math.hypot(gx, gy) >= 0.5, `${id}: pasture ${p.col},${p.row} too near the path at ${c},${r}`);
        }
      }
    }
  }
});

test('AE3: marram grass only on coast maps, on the land side of a beach, never on path, pier or quay', () => {
  const M = THEME.biomes.coastDay.marram;
  assert.equal(biomeOf('day').marram, undefined);
  let total = 0;
  for (const id of coastMaps) {
    const map = getMap(id);
    for (const s of marramSpots(map, M)) {
      const [c, r] = [Math.floor(s.x), Math.floor(s.y)];
      assert.equal(map.terrainAt(c, r), TERRAIN.ground, `${id}: tuft on ${c},${r}`);
      const wet = [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([dx, dy]) => map.terrainAt(c + dx, r + dy) === TERRAIN.water);
      assert.ok(wet, `${id}: tuft away from the water`);
      assert.ok(!(map.quays ?? []).some(([qc, qr, w, h]) => c >= qc && r >= qr && c < qc + w && r < qr + h));
      total++;
    }
  }
  assert.ok(total > 100, `marram tufts: ${total}`);
  assert.ok(marramSpots(getMap('hafenfestung'), M).length > 20, 'the open sea of the Hafenfestung has a beach');
});

test('AE4: the Hafenfestung has a fortress at its three gates, terrain-dark, no red', () => {
  const F = THEME.fortress;
  for (const id of CONFIG.dayPlate) assert.equal(getMap(id).fortress, id === 'hafenfestung', id);
  const L = lstar(F.wall);
  assert.ok(L >= 50 && L <= 62, `wall L* ${L.toFixed(1)}`);
  assert.ok(lstar(F.wall) < lstar(THEME.biomes.coastDay.ground) && lstar(F.wall) > lstar(THEME.biomes.coastDay.path), 'between ground and path');
  for (const c of [F.wall, F.merlon, F.pillar, F.tower, F.ring, F.pole, F.flag]) {
    const [r, g, b] = rgb(c);
    assert.ok(!(r > 150 && r - g > 60 && r - b > 60), `${c}: no new red`);
  }
  const map = getMap('hafenfestung');
  const parts = fortressParts(gatesOf(map));
  assert.equal(parts.walls.length, 6, 'a wall on both sides of each lane');
  assert.equal(parts.towers.length, 6);
  assert.equal(parts.lows.length, 2, 'low walls join north–middle and middle–south');
  // the walls never cross a lane: every wall point past the pillar lies on ground or beyond the map edge
  for (const [x0, y0, x1, y1] of parts.walls) {
    for (let t = 0.1; t <= 1; t += 0.1) { // t = 0 is the pillar on the curb
      const tt = map.terrainAt(Math.floor(x0 + (x1 - x0) * t), Math.floor(y0 + (y1 - y0) * t));
      assert.ok(tt === undefined || tt < 0 || tt === TERRAIN.ground, 'wall on ground');
    }
  }
});
