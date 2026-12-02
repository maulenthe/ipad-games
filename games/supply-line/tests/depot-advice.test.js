// QA 2026-12-02 (Rostfluss v0.76.10, Normal, nach Welle 5): the report promised „Rat mit Menge und Preis“, the preview
// said only „Baue ein Depot nahe den leeren Türmen“ – no price, no rest of the challenge „Höchstens 4 Depots“, no place.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { makeBuilding, checkPlacement } from '../src/sim/buildings.js';
import { buildLimit } from '../src/sim/challenge.js';
import { buildCost } from '../src/sim/talents.js';
import { depotAdvice, depotSpotFor, supplyStep } from '../src/netplan.js';
import { forecastLink } from '../src/wavebar.js';

const rost = (gold = 300) => {
  const s = createState(1, 'rostfluss', 'normal', 'campaign');
  s.gold = gold;
  return s;
};

test('depot step with price and the rest of the challenge limit', () => {
  const s = rost();
  const lim = buildLimit(s, 'depot');
  assert.ok(lim, 'Rostfluss has the depot limit');
  const cost = buildCost(s, 'depot');
  assert.equal(depotAdvice(s), `+1 Depot nahe den Türmen · ${cost} Gold · noch ${lim.n - lim.value} von ${lim.n} frei`);
});

test('depot step: missing gold, and no limit on a map without the challenge', () => {
  const s = rost(10);
  assert.match(depotAdvice(s), new RegExp(`${buildCost(s, 'depot')} Gold, fehlen ${buildCost(s, 'depot') - 10}`));
  const k = createState(1, 'kupferschlucht', 'normal', 'campaign');
  k.gold = 500;
  if (!buildLimit(k, 'depot')) assert.doesNotMatch(depotAdvice(k), /frei/);
});

test('depot step at the limit: move a depot, no build', () => {
  const s = rost();
  const lim = buildLimit(s, 'depot');
  const spots = [];
  for (let row = 0; row < s.world.rows && spots.length < lim.n; row++) {
    for (let col = 0; col < s.world.cols && spots.length < lim.n; col += 3) {
      if (checkPlacement(s, 'depot', col, row).ok) { const b = makeBuilding(s, 'depot', col, row); s.buildings.push(b); spots.push(b); s.netRev = (s.netRev ?? 0) + 1; }
    }
  }
  const after = buildLimit(s, 'depot');
  assert.ok(after?.full, `limit reached: ${after?.value} von ${after?.n}`);
  assert.equal(depotAdvice(s), `Depots ${after.value} von ${after.n} · versetze ein Depot nahe den Türmen`);
});

test('„Zeigen ›“: the free depot tile lies next to the dry towers', () => {
  const s = rost(); // HQ at 13, 12; a crossbow at the west edge of the network
  const t = makeBuilding(s, 'crossbow', 10, 14);
  s.buildings.push(t);
  s.netRev = (s.netRev ?? 0) + 1;
  const spot = depotSpotFor(s, [t.id]);
  assert.ok(spot, 'a free tile exists');
  assert.ok(checkPlacement(s, 'depot', spot.col, spot.row).ok);
  const half = CONFIG.buildings.depot.size / 2;
  assert.ok(Math.hypot(spot.col + half - 10.5, spot.row + half - 14.5) <= 2, `close to the tower: ${spot.col},${spot.row}`);
  assert.equal(depotSpotFor(s, []), null);
});

test('supplyStep names the kind, the report promises a price only with a price', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  s.gold = 200;
  const step = supplyStep(s, { ok: false, level: 'low', id: null });
  assert.equal(step.kind, 'depot');
  assert.match(forecastLink({ ok: false, wave: 6 }, step.text), /mit Menge und Preis/);
  assert.equal(forecastLink({ ok: false, wave: 6 }, 'Kurz leer: rufe, wenn die Türme voll sind'), 'Rat für Welle 6: siehe Vorschau.');
});
