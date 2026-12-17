// QA-SOFORT 14.12. (Hafenfestung W13 → W14, Frostsee W11 → W12 at 3×): a tap in the first 250 ms after a wave called
// the next one before the button named its price („jetzt ✗ Niederlage“) – both matches ended in one wave.
// The call button now waits for the forecast (at most callWaitMs) and asks twice when calling now loses the match.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { callGate, callTap } from '../src/wavebar.js';
import { t } from '../src/i18n.js';

const F = CONFIG.forecast;
// a build phase: the forecast runs (sim/forecast.js forecastable; with or without a tower since QA-SOFORT 17.12.)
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

test('the wave phase never waits; without a tower the button waits for the forecast too (QA-SOFORT 17.12., Rostfluss W2)', () => {
  assert.equal(callTap({ ...build(3, 3), buildings: [] }, null, 0), false, 'no tower: the forecast counts the lives first');
  assert.equal(callGate({ ...build(3, 4), phase: 'wave' }, null, 0), null);
});

// QA-SOFORT 14.12. (Kohlental W10, v0.345.2): the first tap fell into „Prognose rechnet …“, a second tap 0.3 s later
// called the wave at once – 20 → 3 ♥.
test('a tap in the wait does not join the next tap: no call for callSettleMs after the forecast arrives', () => {
  const s = { ...build(10, 5), lives: 20 };
  const small = { lives: 2 };
  assert.equal(callTap(s, null, 100), false, 'first tap in „rechnet …“');
  assert.equal(callTap(s, small, 400), false, 'second tap 0.3 s later, the forecast just arrived');
  assert.equal(callTap(s, small, 400 + F.callSettleMs + 1), true, 'a tap after the settle time calls');
  const t2 = { ...build(11, 5), lives: 20 };
  assert.equal(callTap(t2, small, 50), true, 'without a tap in the wait the first tap calls at once');
});

test('a call that costs at least half of the lives asks twice, like a defeat', () => {
  const s = { ...build(10, 6), lives: 20 };
  const heavy = { lives: 17 };
  assert.ok(17 >= 20 * F.callArmShare);
  assert.equal(callTap(s, heavy, 0), false, 'the first tap arms');
  assert.equal(callGate(s, heavy, 100), 'armed', 'the button says „Nochmal tippen“');
  assert.equal(callTap(s, heavy, 600), true, 'the second tap calls');
  assert.equal(callTap({ ...build(11, 6), lives: 20 }, { lives: 9 }, 10000), true, 'less than half: one tap');
});

// POLISH QA 16.12. (Kohlental W10, v0.367.0): after a build two taps 0.7 s apart did nothing and the button looked ready.
// The gate names the settle time, so the button is grey („wait“ and „settle“) and a swallowed tap lights it up.
test('the settle time after a tap in the wait is a state of its own: grey, then the tap calls', () => {
  const s = { ...build(10, 7), lives: 20 };
  const small = { lives: 2 };
  assert.equal(callTap(s, null, 0), false);
  assert.equal(callGate(s, small, 300), 'settle', 'price shows, the button is still grey');
  assert.equal(callTap(s, small, 700), false, 'a tap in the settle time does not call');
  assert.equal(callGate(s, small, 300 + F.callSettleMs + 1), null, 'ready again');
  assert.equal(callTap(s, small, 300 + F.callSettleMs + 1), true);
  assert.equal(callGate({ ...build(11, 7), lives: 20 }, small, 50), null, 'without a tap in the wait there is no settle time');
});
