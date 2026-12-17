// QA-SOFORT 17.12. (Rostfluss W2, new match, nothing built): the preview said „Munition reicht · in Welle 1 kein Turm
// stand leer“ and the wave button showed no ✗. W2 cost 11 ♥, W3 was the defeat. The forecast now runs without a tower.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forecastable, forecastRun } from '../src/sim/forecast.js';
import { createSupplyPreview } from '../src/supplypreview.js';
import { callCost, previewVerdict } from '../src/wavebar.js';
import { playBot } from './helpers.js';
import { checkPlacement } from '../src/sim/buildings.js';

test('Rostfluss W2 without a tower: the forecast counts the lives, the button and the preview warn', () => {
  const s = playBot([], { mapId: 'rostfluss', rules: 'campaign', untilWave: 1 });
  assert.equal(s.buildings.some((b) => b.type === 'crossbow'), false);
  assert.ok(forecastable(s));
  const f = forecastRun(s);
  assert.ok(f.lives > 0, `W2 costs ${f.lives} ♥`);
  assert.match(callCost(f), /^jetzt (−\d+ ♥|✗ Niederlage)$/);
  const run = createSupplyPreview({ fc: { shown: f }, cover: { shown: null }, advise: () => false, crossbowFix: () => null,
    duelAdvice: () => null, slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined });
  const out = run(s);
  assert.equal(out.ok, false);
  assert.equal(out.cause, 'Kein Turm am Pfad · jeder Gegner kostet ♥');
  assert.doesNotMatch(JSON.stringify(out), /Munition reicht/);
});

// QA-SOFORT 17.12. (Rostfluss W1, Normal: only „Welle 1 · 8 Läufer“ before the wave, W1 cost 8 ♥ and the ★): the same
// warning before wave 1, with the price at the button and „Armbrust ›“ to a free tile at the path.
test('Rostfluss W1 without a tower: warning, price and „Armbrust ›“ before the first wave', () => {
  const s = playBot([], { mapId: 'rostfluss', rules: 'campaign', untilWave: 0 });
  assert.equal(s.wave, 0);
  assert.ok(forecastable(s));
  const f = forecastRun(s);
  assert.ok(f.lives > 0, `W1 costs ${f.lives} ♥`);
  assert.match(callCost(f), /^jetzt (✗ )?(−\d+ ♥|Niederlage)$/);
  const run = createSupplyPreview({ fc: { shown: f }, cover: { shown: null }, advise: () => false, crossbowFix: () => null,
    duelAdvice: () => null, slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined });
  const out = run(s);
  assert.equal(out.cause, 'Kein Turm am Pfad · jeder Gegner kostet ♥');
  assert.equal(out.go, 'Kette + Armbrust ›'); // QA-SOFORT 17.12.: no bolts in the network yet (first-chain.test.js)
  assert.equal(out.pole.tower, 'crossbow');
  assert.ok(checkPlacement(s, 'crossbow', out.pole.col, out.pole.row).ok);
  assert.match(previewVerdict(null, out).text, /^✗ Kein Turm am Pfad · /);
});
