// QA 2026-11-30: tower panel without an own depot said "Hauptquartier · 1 Depot" and "Depot ausgelastet · ausbauen".
// The HQ is not a depot: the panel names the HQ as the bottleneck and the building to upgrade.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { supplyRoute, supplyText } from '../src/netplan.js';

const hq = { type: 'hq' };
const depot = { type: 'depot' };
const shop = { type: 'boltshop' };

test('supply text: the HQ is not counted as a depot', () => {
  assert.equal(supplyText({ src: hq, depots: [hq], bottleneck: null, level: 'ok' }).source, 'Hauptquartier · direkt');
  assert.equal(supplyText({ src: shop, depots: [hq], bottleneck: null, level: 'ok' }).source, 'Werkstatt · über das HQ');
  assert.equal(supplyText({ src: shop, depots: [depot], bottleneck: null, level: 'ok' }).source, 'Werkstatt · 1 Depot');
  assert.equal(supplyText({ src: shop, depots: [depot, hq, depot], bottleneck: null, level: 'ok' }).source, 'Werkstatt · 2 Depots + HQ');
  assert.equal(supplyText({ src: hq, depots: [hq, depot], bottleneck: null, level: 'ok' }).source, 'Hauptquartier · 1 Depot');
  assert.equal(supplyText({ src: null, depots: [], bottleneck: null, level: 'ok' }), null);
});

test('supply text: the bottleneck names the building to upgrade', () => {
  assert.equal(supplyText({ src: hq, depots: [hq], bottleneck: hq, level: 'busy' }).bottleneck, 'HQ ausgelastet · HQ ausbauen');
  assert.equal(supplyText({ src: shop, depots: [depot], bottleneck: depot, level: 'full' }).bottleneck, 'Depot überlastet · Depot ausbauen');
  // QA 2026-12-01: „voll“ read like a good stock; the level drives the colour of the Engpass line.
  assert.equal(supplyText({ src: hq, depots: [hq], bottleneck: hq, level: 'full' }).bottleneck, 'HQ überlastet · HQ ausbauen');
  assert.equal(supplyText({ src: hq, depots: [hq], bottleneck: hq, level: 'full' }).level, 'full');
  assert.equal(supplyText({ src: hq, depots: [hq], bottleneck: hq, level: 'busy' }).level, 'busy');
  assert.equal(supplyText({ src: hq, depots: [hq], bottleneck: null, level: 'ok' }).level, null);
  assert.equal(supplyText({ src: shop, depots: [depot], bottleneck: null, level: 'ok' }).bottleneck, null);
});

test('real state: a crossbow next to the HQ gets bolts "direkt" and a full HQ is the bottleneck', () => {
  const s = createState(1, 'kohlental');
  s.gold = 99999;
  const h = s.buildings.find((b) => b.type === 'hq');
  h.store.bolts = 50;
  let bow = null;
  for (let r = h.row - 2; r <= h.row + 3 && !bow; r++) {
    for (let c = h.col - 2; c <= h.col + 3 && !bow; c++) {
      if (applyAction(s, { type: 'build', building: 'crossbow', col: c, row: r }).ok) bow = s.buildings.at(-1);
    }
  }
  assert.ok(bow, 'a crossbow fits next to the HQ');
  const sr = supplyRoute(s, bow);
  assert.equal(sr.src, h);
  assert.equal(supplyText(sr).source, 'Hauptquartier · direkt');
  h.load = CONFIG.logistics.loadFull + 0.1;
  // Spielgefühl 2026-12-01: in the build phase a filling tower has no bottleneck – nothing is wrong yet.
  assert.equal(supplyText(supplyRoute(s, bow)).bottleneck, null);
  s.phase = 'wave';
  bow.status = 'ok';
  assert.equal(supplyText(supplyRoute(s, bow)).bottleneck, null, 'full tower in the wave: no bottleneck');
  bow.status = 'noAmmo';
  assert.equal(supplyText(supplyRoute(s, bow)).bottleneck, 'HQ überlastet · HQ ausbauen');
  // Stood empty in this wave: the line stays while the tower refills (no flicker).
  bow.status = 'ok';
  s.stats.waveDry = { [bow.id]: CONFIG.stats.drySeconds };
  assert.equal(supplyText(supplyRoute(s, bow)).bottleneck, 'HQ überlastet · HQ ausbauen');
  // Build phase after the wave: the tower the wave report names keeps its bottleneck.
  s.phase = 'build';
  s.stats.waveDry = {};
  s.stats.history.push({ wave: 1, dry: { id: bow.id, secs: 9 } });
  assert.equal(supplyText(supplyRoute(s, bow)).bottleneck, 'HQ überlastet · HQ ausbauen');
});
