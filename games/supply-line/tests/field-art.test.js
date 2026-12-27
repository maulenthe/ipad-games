// ART B5 „Felder sind Gelände, die Karte ist eine Modellplatte“ (fieldart.js, boardview.js): pure geometry.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THEME } from '../src/theme.js';
import { CONFIG } from '../src/config.js';
import { fieldBlobs, treeSpots, groundParts, forestLook, fieldSurface, clearingOf, clearingKey, stumpSpots } from '../src/fieldart.js';
import { plateText, plateGrow } from '../src/boardview.js';
import { heapSpots } from '../src/render.js';
import { getMap, TERRAIN } from '../src/sim/map.js';

const hexL = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const y = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y;
};

test('B5.1: a field tile is 3 circles; its outer edge lies within 0.12 + seam of the tile edge, the inner rect reaches same neighbours', () => {
  const E = THEME.fieldArt.edge;
  for (let col = 0; col < 30; col++) {
    for (let row = 0; row < 30; row++) {
      const b = fieldBlobs(col, row, () => false);
      assert.equal(b.circles.length, 3);
      for (const [x, y, d] of b.circles) {
        assert.ok(d >= E.dia[0] && d <= E.dia[1]);
        assert.ok(Math.abs(x - col - 0.5) <= E.jitter + 1e-9 && Math.abs(y - row - 0.5) <= E.jitter + 1e-9);
        // reach from the tile centre to the side: ≤ 0.5 + 0.12 (the seam adds 0.08 @ 0.5)
        assert.ok(d / 2 + E.jitter <= 0.5 + 0.12 + 1e-9);
      }
      assert.deepEqual(b.rect, [col + 0.15, row + 0.15, col + 0.85, row + 0.85]);
    }
  }
  const inner = fieldBlobs(4, 4, () => true);
  assert.deepEqual(inner.rect, [4, 4, 5, 5], 'a wood is one closed surface');
});

test('B5.2: edge tiles get 2 trees, inner tiles 3–4 (leaf) or 3 (pine); winter keeps its pines', () => {
  const leaf = forestLook('coal');
  const pine = forestLook('coast');
  assert.equal(leaf.kind, 'leaf');
  assert.equal(pine.kind, 'pine');
  assert.equal(forestLook('mountain'), pine);
  assert.equal(forestLook('winter'), null);
  assert.equal(forestLook(undefined), leaf);
  const wood = (c, r) => c >= 0 && c < 5 && r >= 0 && r < 5;
  const seen = new Set();
  for (let c = 0; c < 5; c++) {
    for (let r = 0; r < 5; r++) {
      const edge = c === 0 || r === 0 || c === 4 || r === 4;
      const n = treeSpots(c, r, leaf, wood).length;
      if (edge) assert.equal(n, 2);
      else { assert.ok(n >= 3 && n <= 4); seen.add(n); }
      assert.equal(treeSpots(c, r, pine, wood).length, edge ? 2 : 3);
      for (const t of treeSpots(c, r, leaf, wood)) {
        assert.ok(t.s >= leaf.dia[0] && t.s <= leaf.dia[1]);
        assert.ok(t.x > c - 0.1 && t.x < c + 1.1 && t.y > r - 0.1 && t.y < r + 1.1, 'a crown reaches at most 0.1 into the next tile');
      }
    }
  }
  assert.ok(seen.size >= 1);
  // Waldboden − Boden ≤ 8 L* (ART B5 Prüfung)
  for (const [biome, look] of [['coal', leaf], ['coast', pine]]) {
    const d = hexL(look.ground) - hexL(THEME.biomes[biome].ground);
    assert.ok(d >= 0 && d <= 8, `${biome}: ${d.toFixed(1)}`);
  }
});

test('B5.3: at most 5 parts per tile; ore and copper have 2 flecks, coal lumps glossy, oil 2 puddles; parts stay dark', () => {
  for (const kind of ['ore', 'copper', 'coal', 'oil']) {
    for (let c = 0; c < 20; c++) {
      const parts = groundParts(kind, c, c * 3 + 1);
      assert.ok(parts.length <= 5 && parts.length >= 2, kind);
      if (kind === 'oil') assert.equal(parts.length, 2);
      else assert.ok(parts.length >= 4);
      assert.equal(parts.filter((p) => p.fleck).length, kind === 'ore' || kind === 'copper' ? 2 : 0);
      for (const p of parts) assert.ok(p.x > c && p.x < c + 1, 'inside the tile');
    }
    const P = THEME.fieldArt[kind];
    for (const col of [P.stone, P.lump, P.pool, P.ground].filter(Boolean)) assert.ok(hexL(col) <= 45, `${kind} ${col}`);
  }
  assert.equal(fieldSurface('ore', 'coal', '#000000'), THEME.fieldArt.ore.ground);
  assert.equal(fieldSurface('forest', 'winter', '#2a3436'), '#2a3436');
});

test('B5.3: no spoil heap stands within 2 tiles of a coal field', () => {
  for (const id of CONFIG.campaign.order) {
    const map = getMap(id);
    const f = THEME.biomes.coal.feature;
    for (const s of heapSpots(map, f)) {
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) assert.notEqual(map.terrainAt(s.col + dc, s.row + dr), TERRAIN.coal, id);
    }
  }
});

test('B5.4: the chapter plate reads „II · SALZKÜSTE“, only in the campaign', () => {
  assert.equal(plateText('salzkueste', 'campaign'), 'II · SALZKÜSTE');
  assert.equal(plateText('kohlental', 'campaign'), 'I · KOHLENTAL');
  assert.equal(plateText('polarnacht', 'campaign'), 'III · POLARNACHT');
  assert.equal(plateText('salzkueste', 'classic'), '');
  const B = THEME.board;
  // look „Die Feldkarte“ (28.12.): the sheet lies on a warm table – clearly darker than the paper, never black
  assert.ok(hexL(B.edge.color) - hexL(B.table) >= 25, 'the table is darker than the paper');
});

test('POLISH 5: the chapter plate text keeps ≥ 11 px on screen at every zoom; the table stays darker than the paper of every chapter', () => {
  const T = CONFIG.world.tile;
  const P = THEME.board.plate;
  for (const zoom of [0.3, 0.42, 0.6, 1, 2]) {
    assert.ok(P.font * T * zoom * plateGrow(T, zoom) >= P.minPx - 1e-9, `zoom ${zoom}`);
  }
  assert.equal(plateGrow(T, 1), 1, 'no growth at zoom 1');
  for (const name of ['day', 'mountainDay', 'coastDay', 'winterDay']) {
    assert.ok(hexL(THEME.board.table) < hexL(THEME.biomes[name].ground), `table darker than ${name}`);
  }
  assert.ok(Math.abs(hexL(THEME.board.grain) - hexL(THEME.board.table)) >= 5, 'the grain is visible on the table');
});

test('POLISH 5: the glacier stays ≤ the path in L*, its arcs are ≥ 2 px at zoom 1', () => {
  const G = THEME.winterArt.glacier;
  assert.ok(hexL(G.fill) <= hexL(THEME.biomes.winter.path) + 0.1);
  assert.ok(G.ogive.w >= 2 && G.ogive.shadeW >= 1.5);
});

test('POLISH 5: a sawmill clears its forest tile (4 corner stumps), a worked-out forest field shows stumps only', () => {
  const cols = 10;
  const isForest = (c, r) => c < 5 && r < 5;
  const fields = [{ kind: 'forest', tiles: new Set([0, 1, 2]) }, { kind: 'ore', tiles: new Set([7]) }];
  const b = [{ type: 'sawmill', col: 2, row: 3 }, { type: 'sawmill', col: 8, row: 8 }, { type: 'crossbow', col: 1, row: 1 }];
  const { cut, bare } = clearingOf(b, cols, isForest, [0, 0], (i) => fields[i].tiles, (i) => fields[i].kind);
  assert.deepEqual([...cut], [32], 'only the sawmill on the wood');
  assert.deepEqual([...bare].sort(), [0, 1, 2], 'the empty ore field keeps its look');
  assert.equal(clearingOf(b, cols, isForest, [5, 0], (i) => fields[i].tiles, (i) => fields[i].kind).bare.size, 0);
  assert.equal(clearingOf(b, cols, isForest, null, () => new Set(), () => 'forest').bare.size, 0);
  // the key changes when a sawmill comes or a field empties, not for other buildings
  const k0 = clearingKey(b, [5, 0]);
  assert.notEqual(clearingKey(b, [0, 0]), k0);
  assert.notEqual(clearingKey(b.slice(1), [5, 0]), k0);
  assert.equal(clearingKey([...b, { type: 'depot', col: 4, row: 4 }], [5, 0]), k0);
  const S = THEME.fieldArt.stump;
  assert.equal(S.dia, 0.1);
  const corners = stumpSpots(2, 3, true, forestLook('coal'), () => true);
  assert.equal(corners.length, 4);
  for (const p of corners) assert.ok(p.x >= 2 && p.x <= 3 && p.y >= 3 && p.y <= 4);
  const look = forestLook('coal');
  assert.equal(stumpSpots(2, 3, false, look, () => true).length, treeSpots(2, 3, look, () => true).length, 'one stump per tree');
});
