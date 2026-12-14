// QA-SOFORT 14.12. (Hafenfestung W13 → W14, Frostsee W11 → W12 at 3×): a tap in the first 250 ms after a wave called
// the next one before the button named its price („jetzt ✗ Niederlage“) – both matches ended in one wave.
// The call button now waits for the forecast (at most callWaitMs) and asks twice when calling now loses the match.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { callGate, callTap } from '../src/wavebar.js';
import { t } from '../src/i18n.js';

const F = CONFIG.forecast;
// a build phase with a tower: the forecast runs (sim/forecast.js forecastable)
const build = (wave, seed = 1) => ({ seed, wave, phase: 'build', mapId: 'kohlental', rules: 'campaign', buildings: [{ type: 'crossbow' }] });

test('no forecast yet: the tap does not call, the button says „Prognose rechnet …“ – at most callWaitMs', () => {
  const s = build(13);
  assert.equal(callGate(s, null, 0), 'wait');
  assert.equal(callTap(s, null, 250), false, 'a tap 250 ms after the wave');
  assert.equal(callTap(s, null, F.callWaitMs + 1), true, 'without a forecast the button calls after callWaitMs');
  const next = build(14);
  assert.equal(callTap(next, { lives: 0 }, 10), true, 'with the forecast the first tap calls');
  assert.equal(t('Prognose rechnet …'), 'Prognose rechnet …');
});

test('„✗ Niederlage“: the first tap arms, the second within callArmMs calls; later the first tap arms again', () => {
  const s = build(20, 2);
  const lost = { lives: 19, fatal: true };
  assert.equal(callTap(s, lost, 0), false);
  assert.equal(callGate(s, lost, 100), 'armed');
  assert.equal(callTap(s, lost, 500), true);
  assert.equal(callTap(s, lost, 600), false, 'armed again after the call');
  assert.equal(callTap(s, lost, 600 + F.callArmMs + 1), false, 'too late: the first tap again');
  assert.equal(callGate(s, { lives: 6 }, 700 + F.callArmMs * 2), null);
  assert.equal(callTap(build(21, 2), { lives: 6 }, 10000), true, 'a loss of lives (not the match) calls at once');
});

test('no tower (no forecast at all) and the wave phase never wait', () => {
  assert.equal(callTap({ ...build(3, 3), buildings: [] }, null, 0), true);
  assert.equal(callGate({ ...build(3, 4), phase: 'wave' }, null, 0), null);
});
