// Map 2 "Messingküste" with its own face (SL 1.1 Punkt 7, 09.12.): a harbour basin, the HQ out on the mole.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { migrate } from '../src/sim/migrate.js';
import { getMap, TERRAIN } from '../src/sim/map.js';
import { checkPlacement } from '../src/sim/buildings.js';

const M = 'messingkueste';
const water = (m, c, r) => m.terrainAt(c, r) === TERRAIN.water;
/** Path tiles of the map within `reach` of the tile centre (col, row), as "c,r". */
function pathInReach(m, col, row, reach) {
  const out = new Set();
  for (let r = 0; r < m.rows; r++) {
    for (let c = 0; c < m.cols; c++) {
      if (m.terrainAt(c, r) === TERRAIN.path && Math.hypot(c - col, r - row) <= reach) out.add(`${c},${r}`);
    }
  }
  return out;
}

test('Messingküste: the HQ stands on the mole, water above, below and to the right of it', () => {
  const m = getMap(M);
  const { col, row } = CONFIG.maps[M].hq;
  // Water arms one row above and below the mole, the mouth of the basin east of it.
  for (let c = 21; c <= 33; c++) assert.ok(water(m, c, 10) && water(m, c, 15), `arms at column ${c}`);
  for (let r = 11; r <= 14; r++) assert.ok(water(m, 34, r), `mouth at row ${r}`);
  assert.ok(row >= 11 && row + 1 <= 14 && col >= 21 && col + 1 <= 33, 'HQ on the mole');
  // The mole is land: the only way in from the land is its neck in the west.
  for (let r = 11; r <= 14; r++) assert.equal(water(m, 20, r), false);
});

test('Messingküste: both quays run along the arms, the routes meet at the neck of the mole', () => {
  const m = getMap(M);
  const quays = [9, 16];
  for (const r of quays) for (let c = 20; c <= 34; c++) assert.equal(m.terrainAt(c, r), TERRAIN.path, `quay ${c},${r}`);
  const [north, south] = m.routes;
  assert.deepEqual(south.junction, [19.5, 12.5], 'the junction is the neck');
  assert.ok(north.len > south.len + 20, 'the north route runs a loop first');
  assert.ok(south.len >= 80, `south route ${south.len}`);
});

test('Messingküste: a crossbow on the mole edge reaches its quay, a mortar in the middle reaches both', () => {
  const m = getMap(M);
  const cross = CONFIG.buildings.crossbow.tower.range;
  const mortar = CONFIG.buildings.mortar.tower.range;
  const north = pathInReach(m, 27, 11, cross);
  assert.ok([...north].some((k) => k.endsWith(',9')), 'north edge → north quay');
  assert.ok(![...north].some((k) => k.endsWith(',16')), 'not the south quay');
  const mid = pathInReach(m, 24, 12, mortar);
  assert.ok([...mid].some((k) => k.endsWith(',9')) && [...mid].some((k) => k.endsWith(',16')), 'mortar → both quays');
  // The T west of the neck: next to the tail (row 12, column 15) and two tiles from the neck (column 19).
  const t = pathInReach(m, 17, 13, 2.01);
  for (const k of ['17,12', '15,13', '19,13']) assert.ok(t.has(k), k);
});

test('Messingküste: the 3 coal fields lie in the T west of the neck, the ore at the root of the mole', () => {
  const { coal, ore } = CONFIG.maps[M].resources;
  assert.deepEqual(coal, [[18, 13, 1, 3]]);
  const [oc, or] = ore[0];
  assert.ok(oc >= 21 && or >= 11 && or + ore[0][3] - 1 <= 14, 'ore on the mole');
  const s = createState(1, M, 'normal', 'campaign');
  s.gold = 999;
  assert.match(checkPlacement(s, 'crossbow', 25, 10).reason, /Wasser/);
});

test('loading a v45 Messingküste match starts it again in the harbour; other maps keep their match', () => {
  const old = createState(7, M, 'easy', 'campaign');
  old.buildings.push({ ...old.buildings[0], id: 99, type: 'crossbow', col: 23, row: 10 }); // stood where the arm is now
  old.wave = 9;
  old.saveVersion = 45;
  const s = migrate(JSON.parse(JSON.stringify(old)));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.wave, 0);
  assert.deepEqual([s.seed, s.difficulty, s.rules], [7, 'easy', 'campaign']);
  assert.equal(s.buildings.some((b) => b.id === 99), false);
  const other = createState(7, 'kohlental', 'normal', 'campaign');
  other.wave = 9;
  other.saveVersion = 45;
  assert.equal(migrate(JSON.parse(JSON.stringify(other))).wave, 9);
});
