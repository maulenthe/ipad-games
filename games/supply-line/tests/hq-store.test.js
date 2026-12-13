// HQ-Lager im gleichen Bild (Gesellschafter 07.12., Paket C „Depots speichern“): the HQ store looks like the depot store.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { hqGoods } from '../src/sim/buildings.js';
import { depotView } from '../src/depotview.js';

test('the HQ store lists ammo and raw goods of the unlocked chains only', () => {
  const kohle = createState(1, 'kohlental', 'normal', 'campaign');
  assert.deepEqual(hqGoods(kohle), { n: 0, ammo: ['bolts'], raw: ['wood'] });
  const polar = createState(1, 'polarnacht', 'normal', 'campaign'); // chain B, C (Probe „Feuer am Osttor“) and F from the start
  assert.deepEqual(hqGoods(polar).ammo, ['bolts', 'grenades', 'fireoil', 'flak']);
  assert.deepEqual(hqGoods(polar).raw, ['wood', 'ore', 'coal', 'iron', 'oil', 'gas']);
  const salz = createState(1, 'salzkueste', 'normal', 'campaign');
  assert.ok(!hqGoods(salz).ammo.includes('acid'), 'acid only after the research');
  salz.tech.chainE = true;
  assert.ok(hqGoods(salz).ammo.includes('acid'), 'the research adds acid (cache follows the research)');
  assert.ok(hqGoods(salz).raw.includes('salt'));
});

test('the HQ store card: bar over the ammo, „n / cap“, raw goods as numbers, no switch', () => {
  const v = depotView({ kind: 'hq', level: 1, stages: 1, load: 0.2, loadLevel: 'ok', now: { radius: 4, throughput: 6 }, gold: 0, next: null,
    store: { cap: 200, on: true, hq: true, slow: null, goods: [['bolts', 50], ['grenades', 250]], raw: [['wood', 14.6], ['ore', 0]] } });
  assert.equal(v.store.button, null);
  assert.deepEqual(v.store.rows.map((r) => r.text), ['50 / 200', '200 / 200 ✓']);
  assert.deepEqual(v.store.raw.map((r) => [r.good, r.text]), [['wood', '14'], ['ore', '0']]);
  assert.match(v.store.tip, /Überschuss aller Werke/);
  assert.equal(v.store.note, '');
  const depot = depotView({ kind: 'depot', level: 1, stages: 1, load: 0.2, loadLevel: 'ok', now: { radius: 3, throughput: 4, store: 12 }, gold: 0, next: null,
    store: { cap: 12, on: true, slow: null, goods: [['bolts', 3]] } });
  assert.equal(depot.store.button, 'Lager an', 'the depot keeps its switch');
  assert.equal(depot.store.raw, null);
});
