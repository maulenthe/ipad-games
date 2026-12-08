// QA-Spaß 08.12. (Eisenkessel): the tower ghost names the fronts its range reaches („Trifft Nord + Süd“).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { getMap } from '../src/sim/map.js';
import { placementPreview, routesHit, frontLabel } from '../src/placement.js';
import { statsFor } from '../src/sim/towers.js';

const crossbow = statsFor('crossbow', 0, 0).range;

test('routesHit: a tower next to the Eisenkessel HQ reaches both fronts, one in the north loop only the north', () => {
  const m = getMap('eisenkessel');
  assert.deepEqual(routesHit(m, 17.5, 12.5, crossbow), [0, 1]);
  assert.deepEqual(routesHit(m, 19.5, 6.5, crossbow), [0], 'north loop (ore) sees only the north front');
  assert.deepEqual(routesHit(m, 19.5, 19.5, crossbow), [1], 'south loop (coal) sees only the south front');
});

test('routesHit: the minimum range of a mortar counts (a path only inside it is not hit)', () => {
  const m = getMap('kohlental');
  const [x, y] = m.routes[0].pts[1];
  assert.deepEqual(routesHit(m, x, y, 0.5, 0), [0]);
  assert.deepEqual(routesHit(m, x + 30, y + 30, 1, 0), []);
});

test('frontLabel: names fronts by their short pier name, single-route maps only warn', () => {
  const piers = CONFIG.maps.eisenkessel.piers;
  assert.equal(frontLabel([0, 1], piers, 2), 'Trifft Nord + Süd');
  assert.equal(frontLabel([1], piers, 2), 'Trifft nur Süd');
  assert.equal(frontLabel([], piers, 2), 'Trifft keinen Weg');
  assert.equal(frontLabel([0], undefined, 1), null);
  assert.equal(frontLabel([], undefined, 1), 'Trifft keinen Weg');
});

test('placement preview: the crossbow ghost in the kettle says „Trifft Nord + Süd“ with a green edge', () => {
  const s = createState(1, 'eisenkessel');
  s.gold = 99999;
  const hq = s.buildings.find((b) => b.type === 'hq');
  let found = null;
  for (let r = hq.row - 2; r <= hq.row + 3 && !found; r++) {
    for (let c = hq.col - 3; c <= hq.col + 4 && !found; c++) {
      const p = placementPreview(s, 'crossbow', c, r);
      if (p.ok && p.fronts.length === 2) found = p;
    }
  }
  assert.ok(found, 'a kettle tile next to the HQ');
  assert.equal(found.label, 'Trifft Nord + Süd');
  const flak = placementPreview(s, 'flak', found.col, found.row);
  assert.equal(flak.fronts, null, 'flak keeps its air label');
});
