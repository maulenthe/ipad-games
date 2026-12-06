import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shoreGeometry, isShoreLand, shoreBand } from '../src/shoreview.js';
import { THEME } from '../src/theme.js';
import { TERRAIN, getMap } from '../src/sim/map.js';

// 8 × 6 test map: a river in columns 3–4, a bridge in row 2, a path tile in row 4 (ford), quay water at the bottom.
function fake({ quays = [] } = {}) {
  const cols = 8;
  const rows = 6;
  const at = (c, r) => {
    if (c === 3 || c === 4) {
      return r === 2 ? TERRAIN.bridge : TERRAIN.water;
    }
    if (r === 4 && c === 2) return TERRAIN.path;
    return TERRAIN.ground;
  };
  return { cols, rows, quays, terrainAt: (c, r) => (c < 0 || r < 0 || c >= cols || r >= rows ? -1 : at(c, r)) };
}

test('B6.1: land circles sit on every water ↔ land edge and reach at most 0.23 tiles into the water', () => {
  const map = fake();
  const geo = shoreGeometry(map);
  assert.ok(geo.land.length > 0);
  for (const o of geo.land) {
    assert.ok(isShoreLand(map, o.col, o.row), `circle colour tile ${o.col},${o.row} is land`);
    const edgeX = o.nx ? (o.nx > 0 ? o.col + 1 : o.col) : null;
    const edgeY = o.ny ? (o.ny > 0 ? o.row + 1 : o.row) : null;
    if (edgeX !== null && !o.ny) assert.ok((o.x - edgeX) * Math.sign(o.nx) + o.r <= 0.23 + 1e-9, 'reach ≤ 0.23');
    if (edgeY !== null && !o.nx) assert.ok((o.y - edgeY) * Math.sign(o.ny) + o.r <= 0.23 + 1e-9, 'reach ≤ 0.23');
  }
});

test('B6.1: at most 4 circles per edge, spaced so no straight piece is longer than 0.5 tiles', () => {
  const geo = shoreGeometry(fake());
  const edges = new Map();
  for (const o of geo.land) {
    if (o.nx && o.ny) continue; // corner circle
    const k = o.nx ? `v${o.nx > 0 ? o.col + 1 : o.col},${Math.floor(o.y)}` : `h${Math.floor(o.x)},${o.ny > 0 ? o.row + 1 : o.row}`;
    if (!edges.has(k)) edges.set(k, []);
    edges.get(k).push(o.nx ? o.y : o.x);
  }
  for (const [k, list] of edges) {
    assert.ok(list.length <= 4, k);
    list.sort((a, b) => a - b);
    const base = Math.floor(list[0]);
    assert.ok(list[0] - base <= 0.25 && base + 1 - list.at(-1) <= 0.25, `${k}: ends covered`);
    for (let i = 1; i < list.length; i++) assert.ok(list[i] - list[i - 1] <= 0.5, `${k}: gap`);
  }
});

test('B6.1: bridge, path (ford) and quay edges stay straight – no circles there', () => {
  const map = fake({ quays: [[3, 5, 2, 1]] });
  const geo = shoreGeometry(map);
  for (const o of geo.land) {
    const t = map.terrainAt(o.col, o.row);
    assert.notEqual(t, TERRAIN.bridge);
    assert.notEqual(t, TERRAIN.path);
    assert.ok(!(o.row === 5 && o.ny === 0 && o.y > 5), 'no circle on quay water');
  }
  assert.ok(geo.keep.every(([c, r]) => map.terrainAt(c, r) !== TERRAIN.bridge && map.terrainAt(c, r) !== TERRAIN.path));
  assert.ok(!geo.wet.some(([c, r]) => r === 5), 'quay water is not painted');
  assert.equal(shoreGeometry(map), geo, 'cached per map');
});

test('B6.1: every water map gets a soft shore; band colours per chapter', () => {
  for (const id of ['rostfluss', 'salzkueste', 'gletscher', 'frostsee']) {
    const geo = shoreGeometry(getMap(id));
    assert.ok(geo.land.length > 20, id);
  }
  assert.equal(shoreBand('coal', '#000000'), THEME.shoreArt.band.coal);
  assert.equal(shoreBand(undefined, '#000000'), THEME.shoreArt.band.coal);
  assert.equal(shoreBand('coast', '#000000'), THEME.shoreArt.band.coast);
  assert.match(shoreBand('winter', '#262d36'), /^rgb\(/);
});
