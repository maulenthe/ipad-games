// QA-SOFORT 17.12. (Rostfluss W2, new match, nothing built): the preview said „Munition reicht · in Welle 1 kein Turm
// stand leer“ and the wave button showed no ✗. W2 cost 11 ♥, W3 was the defeat. The forecast now runs without a tower.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forecastable, forecastRun } from '../src/sim/forecast.js';
import { createSupplyPreview } from '../src/supplypreview.js';
import { callCost } from '../src/wavebar.js';
import { playBot } from './helpers.js';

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
