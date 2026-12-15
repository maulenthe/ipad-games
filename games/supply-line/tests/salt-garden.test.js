// ART AH (Art 15.12.): the lagoon of Salzküste is a salt garden – six flat basins from sea water to the white crust.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THEME } from '../src/theme.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { saltBasins, drawSaltGarden, inSaltGarden } from '../src/saltview.js';
import { glintSpots, bargeSpots } from '../src/seaview.js';

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [16, 8, 0].map((s) => ((n >> s) & 255) / 255); };
const Lstar = (hex) => {
  const Y = rgb(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y;
};
const hsl = (hex) => {
  const [r, g, b] = rgb(hex);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
  const h = max === r ? (60 * ((g - b) / (max - min)) + 360) % 360 : max === g ? 60 * ((b - r) / (max - min) + 2) : 60 * ((r - g) / (max - min) + 4);
  return { h, s };
};
const area = (b) => (b.x1 - b.x0) * (b.y1 - b.y0);

test('AH2: six basins under the canal, inside the lagoon, numbered as the water flows, dams offset', () => {
  const map = getMap('salzkueste');
  const list = saltBasins(map);
  assert.deepEqual(list.map((b) => b.n), [1, 2, 3, 4, 5, 6]);
  const [qx, qy, qw, qh] = map.quays[0];
  for (const b of list) {
    assert.ok(b.x0 >= qx && b.x1 <= qx + qw && b.y0 >= 8 && b.y1 <= qy + qh, `basin ${b.n} in the lagoon below the canal`);
    for (let y = Math.floor(b.y0); y < b.y1; y++) {
      for (let x = Math.floor(b.x0); x < b.x1; x++) assert.equal(map.terrainAt(x, y), TERRAIN.water, 'ground stays water');
    }
  }
  // upper row west → east 1, 2, 3; lower row east → west 4, 5, 6
  assert.ok(list[0].x0 < list[1].x0 && list[1].x0 < list[2].x0 && list[3].x0 > list[4].x0 && list[4].x0 > list[5].x0);
  assert.ok(list[0].y0 < list[5].y0);
  const S = map.saltGarden;
  assert.notDeepEqual(S.top, S.bottom, 'long dams are offset – no grid');
  // no two basins overlap
  for (const a of list) for (const b of list) {
    if (a !== b) assert.ok(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0, `${a.n} and ${b.n}`);
  }
  assert.deepEqual(saltBasins(getMap('hafenfestung')), [], 'only Salzküste');
});

test('AH2 + Grenze AH: L* rises basin by basin, pink stays muted, light basins ≤ 30 % of the lagoon', () => {
  const G = THEME.saltGarden;
  const L = G.basins.map(Lstar);
  assert.ok(L[0] < L[1] && L[1] < L[2], 'basins 1 < 2 < 3');
  assert.ok(L[3] < L[4] && L[4] < L[5], 'basins 4 < 5 < 6');
  for (const [i, want] of [[0, 54], [1, 66], [2, 74], [3, 68], [4, 80], [5, 92]]) assert.ok(Math.abs(L[i] - want) <= 2, `basin ${i + 1}: L* ${L[i]}`);
  for (const c of [G.basins[3], G.basins[4]]) {
    const { h, s } = hsl(c);
    assert.ok(s <= 0.30 && h >= 0 && h <= 15, `${c}: muted pink, not signal red`);
  }
  const map = getMap('salzkueste');
  const ground = Lstar(THEME.biomes.coastDay.ground);
  const light = saltBasins(map).filter((b) => Lstar(G.basins[b.n - 1]) > ground);
  assert.deepEqual(light.map((b) => b.n), [5, 6], 'only basins 5–6 are lighter than the meadow');
  const cones = G.cones.d.reduce((a, d) => a + Math.PI * (d / 2) ** 2, 0);
  const [, , qw, qh] = map.quays[0];
  assert.ok((light.reduce((a, b) => a + area(b), 0) + cones) / (qw * qh) <= 0.30);
  assert.ok(Lstar(G.dam) > Lstar(THEME.biomes.coastDay.path) + 20, 'a dam never reads as the enemy path');
});

test('AH1–AH3: each basin is one flat fill; night darkens them, the crust less', () => {
  const draw = (day) => {
    const fills = [];
    const ctx = new Proxy({ globalAlpha: 1 }, {
      get(o, k) { if (k in o) return o[k]; return () => {}; },
      set(o, k, v) { o[k] = v; return true; },
    });
    ctx.fill = () => fills.push(ctx.fillStyle);
    drawSaltGarden(ctx, { ...getMap('salzkueste'), day }, 32);
    return fills;
  };
  const G = THEME.saltGarden;
  const day = draw(true);
  for (const c of G.basins) assert.equal(day.filter((f) => f === c).length, 1, `${c} once by day`);
  assert.ok(day.includes(G.dam) && day.includes(G.sluice.fill) && day.includes(G.cones.light) && day.includes(G.cones.shade));
  assert.ok(!day.some((f) => String(f).startsWith('rgba(10,14,18')), 'no night by day');
  const night = draw(false);
  assert.equal(night.filter((f) => f === `rgba(10,14,18,${G.night.alpha})`).length, 6, 'dams and 5 basins under the night');
  assert.equal(night.filter((f) => f === `rgba(10,14,18,${G.night.saltAlpha})`).length, 1, 'the crust stays the lightest');
  const none = [];
  drawSaltGarden({ fill: () => none.push(1) }, getMap('hafenfestung'), 32);
  assert.equal(none.length, 0);
});

test('AH: glints only in basins 1–2 (rare), barges stay in the canal', () => {
  const map = getMap('salzkueste');
  const garden = glintSpots(map).filter((s) => inSaltGarden(map, s.x, s.y));
  const b12 = saltBasins(map).filter((b) => b.n <= 2);
  for (const s of garden) assert.ok(b12.some((b) => s.x > b.x0 && s.x < b.x1 && s.y > b.y0 && s.y < b.y1), 'glint in basin 1 or 2');
  const tiles = b12.reduce((a, b) => a + area(b), 0);
  assert.ok(garden.length / tiles < 0.10, `${garden.length} glints on ${tiles} tiles`);
  const top = map.saltGarden.dam - THEME.saltGarden.mainW / 2;
  for (const b of bargeSpots(map)) assert.ok(b.y < top - 0.2, 'barge in the canal');
});
