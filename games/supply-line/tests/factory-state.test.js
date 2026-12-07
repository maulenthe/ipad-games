// ART K1/K2 (Art 06.12., CEO-Ja zur Probe 07.12.): Werk-Vorrang and Frost are states at the building.
// K1: badge pops 0.7 → 1.1 → 1.0 when switched on, shrinks away when lost; the light dot starts at the supplier.
// K2: only a hall slowed by the map's frost rule gets rime, its smoke rises slowly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../src/sim/state.js';
import { THEME } from '../src/theme.js';
import { prioScale, frostOf, supplierOf } from '../src/factorystate.js';
import { playBot } from './helpers.js';
import { FLAK_F_NOSTEER } from './bots-frost.js';

const P = THEME.factory.prio;

test('K1: the badge pops 0.7 → 1.1 → 1.0 in 250 ms and shrinks away in 200 ms', () => {
  assert.equal(P.badge, 0.38);
  assert.ok(P.badge * 48 >= 18, 'badge ≥ 18 px at zoom 1');
  assert.equal(prioScale(0, true), P.popFrom);
  assert.ok(Math.abs(prioScale(P.pop / 2, true) - P.popPeak) < 1e-9, 'peak in the middle');
  assert.ok(prioScale(P.pop * 0.9, true) < P.popPeak && prioScale(P.pop * 0.9, true) > 1);
  assert.equal(prioScale(P.pop, true), null, 'then it stands at 1');
  assert.equal(prioScale(0, false), 1);
  assert.ok(Math.abs(prioScale(P.shrink / 2, false) - 0.5) < 1e-9);
  assert.equal(prioScale(P.shrink, false), null, 'gone');
});

test('K2: frost only on the slowed hall of Frostsee', () => {
  const frost = createState(1, 'frostsee', 'normal', 'campaign');
  const coal = createState(1, 'kohlental', 'normal', 'campaign');
  assert.equal(frostOf(frost, { type: 'smelter' }), 2.5);
  assert.equal(frostOf(frost, { type: 'foundry' }), 1);
  assert.equal(frostOf(coal, { type: 'smelter' }), 1);
  assert.ok(THEME.factory.frost.smokeRise < 1, 'frozen smoke rises slower');
});

test('K1: the light dot of a switch starts at the supplier (smelter → flak works)', () => {
  const s = playBot(FLAK_F_NOSTEER, { mapId: 'frostsee', rules: 'campaign', spend: true, untilWave: 7 });
  const works = s.buildings.find((b) => b.type === 'flakworks');
  const smelters = s.buildings.filter((b) => b.type === 'smelter');
  const from = supplierOf(s, works);
  assert.ok(from && smelters.some((m) => Math.abs(m.col + 0.5 - from.x) < 1.01 && Math.abs(m.row + 0.5 - from.y) < 1.01), 'a smelter');
  assert.equal(supplierOf(s, s.buildings.find((b) => b.type === 'sawmill')), null, 'an extractor has no supplier');
});

test('render.js draws K1/K2 instead of the old 12 px ★ text at the factory corner', () => {
  const r = readFileSync(new URL('../src/render.js', import.meta.url), 'utf8');
  assert.match(r, /drawFrost\(ctx, state, b, x, y, s\);\n\s+drawPrioState\(ctx, b, x, y, s, T, zoomNow, now\);/);
  assert.match(r, /noteFactoryStates\(state, now\)/);
  assert.match(r, /drawPrioRide\(ctx, T, now\)/);
  assert.doesNotMatch(r, /b\.prio && !d\.tower/);
});
