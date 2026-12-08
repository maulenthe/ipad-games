// ART P3 „Das Land lebt im Netzlicht“: scenery groups on free ground, away from the path, fixed per map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { sceneryOf, sceneryCover } from '../src/sceneryview.js';

const S = CONFIG.scenery;

test('every map: at most 8 groups, pieces on free ground ≥ 2 tiles from the path, never on a field', () => {
  for (const id of Object.keys(CONFIG.maps)) {
    const map = getMap(id);
    const pieces = sceneryOf(map);
    const groups = new Set(pieces.map((p) => p.group));
    assert.ok(groups.size <= S.maxGroups, `${id}: ${groups.size} groups`);
    const seen = new Set();
    for (const p of pieces) {
      assert.equal(map.terrainAt(p.col, p.row), TERRAIN.ground, `${id}: piece on ${p.col},${p.row}`);
      assert.ok(!seen.has(`${p.col},${p.row}`), `${id}: two pieces on one tile`);
      seen.add(`${p.col},${p.row}`);
      for (let r = p.row - S.pathGap + 1; r < p.row + S.pathGap; r++) {
        for (let c = p.col - S.pathGap + 1; c < p.col + S.pathGap; c++) {
          if (c >= 0 && r >= 0 && c < map.cols && r < map.rows) assert.notEqual(map.terrainAt(c, r), TERRAIN.path, `${id}: path near ${p.col},${p.row}`);
        }
      }
    }
    for (const g of groups) {
      const n = pieces.filter((p) => p.group === g).length;
      assert.ok(n >= 1 && n <= 3, `${id}: group of ${n}`);
      assert.equal(pieces.filter((p) => p.group === g && p.window).length, 1, `${id}: one house per group`);
    }
    if (map.biome !== 'coast') assert.ok(!pieces.some((p) => p.kind === 'boat'), `${id}: boat away from the sea`);
  }
});

test('the same map always gets the same scenery; both halves of a big map get groups', () => {
  const a = JSON.stringify(sceneryOf(getMap('hafenfestung')));
  assert.equal(JSON.stringify(sceneryOf(getMap('hafenfestung'))), a);
  for (const id of ['kohlental', 'hafenfestung']) {
    const map = getMap(id);
    const pieces = sceneryOf(map).filter((p) => p.window);
    const left = pieces.filter((p) => p.col < map.cols / 2).length;
    assert.ok(left >= 2 && pieces.length - left >= 2, `${id}: ${left} left, ${pieces.length - left} right`);
  }
});

test('a building on a piece hides it (the terrain is drawn again)', () => {
  const map = getMap('kohlental');
  const p = sceneryOf(map)[0];
  assert.equal(sceneryCover(map, []), '');
  assert.equal(sceneryCover(map, [{ type: 'smelter', col: p.col, row: p.row }]), '0,');
});

test('windows light up one after the other inside the net light and go dark outside', async () => {
  const { createWindows } = await import('../src/sceneryview.js');
  const map = getMap('kohlental');
  const houses = sceneryOf(map).filter((p) => p.window);
  const calls = [];
  const ctx = { fillRect: (x, y) => calls.push([x, y]), beginPath() {}, arc() {}, fill() {}, globalAlpha: 1, fillStyle: '' };
  const draw = createWindows();
  const inLight = new Set(houses.slice(0, 3).map((p) => `${p.col},${p.row}`));
  const lit = (c, r) => (inLight.has(`${c},${r}`) ? c / 10 : -1);
  const at = (now) => { calls.length = 0; draw(ctx, map, 48, now, lit, null); return calls.length; };
  assert.equal(at(10), 1); // the first window at once
  assert.equal(at(10 + S.windowStep), 2);
  assert.equal(at(10 + 2 * S.windowStep), 3);
  assert.equal(at(20), 3); // the others stay dark
  inLight.clear(); // a saboteur cuts the depot
  assert.equal(at(21), 0);
});
