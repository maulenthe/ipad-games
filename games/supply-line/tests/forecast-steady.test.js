// QA-SOFORT 16.12. (v0.360.3, Kohlental W8 and Eisenkessel W13): without a tap the preview went „✓ hält“ → „18 von 20 ♥“
// → „✓ hält“, and the call button „jetzt ✗ −3 ♥“ came and went. A close wave lands on both sides from round to round;
// forecast and call price now show the range of the last rounds (sim/forecast.js steadyJoin) and hold it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot } from './helpers.js';
import { BOTH_E } from './bots-eisen.js';
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/state.js';
import { steadyJoin, forecastStart, forecastStep, forecastResult } from '../src/sim/forecast.js';
import { createForecastRun } from '../src/forecastrun.js';
import { forecastHead, callCost } from '../src/wavebar.js';
import { CONFIG } from '../src/config.js';

const F = CONFIG.forecast;
const r = (lives, extra = {}) => ({ wave: 8, lives, fatal: false, ok: lives === 0, ...extra });

test('steadyJoin: rounds on both sides of a close wave become one range that stays', () => {
  const rounds = [];
  let shown = null;
  const seen = [];
  for (const lives of [0, 2, 0, 2, 0, 1, 2, 0, 2, 0]) {
    shown = steadyJoin(rounds, r(lives), F.steadyRounds, shown);
    seen.push(forecastHead(shown, 20));
  }
  assert.equal(seen[0], 'Prognose: ✓ hält');
  assert.deepEqual(new Set(seen.slice(1)), new Set(['Prognose: knapp · 0 bis −2 ♥']), seen.join(' | '));
  assert.equal(callCost(shown), 'jetzt ✗ 0 bis −2 ♥', 'the call button names the same range');
});

test('steadyJoin: a real change still comes through (stocks filled after a wave), a small narrowing does not', () => {
  const rounds = [];
  let shown = steadyJoin(rounds, r(11), F.steadyRounds, null);
  for (let i = 0; i < F.steadyRounds; i++) shown = steadyJoin(rounds, r(0), F.steadyRounds, shown);
  assert.equal(shown.lives, 0, 'after steadyRounds rounds without it, the old −11 ♥ drops out');
  assert.equal(forecastHead(shown, 20), 'Prognose: ✓ hält');
  const small = [];
  let held = steadyJoin(small, r(3, { low: 1 }), F.steadyRounds, null);
  for (let i = 0; i < F.steadyRounds; i++) held = steadyJoin(small, r(2, { low: 1 }), F.steadyRounds, held);
  assert.equal(held.lives, 3, 'one ♥ narrower: the shown range stays');
  assert.equal(steadyJoin([], r(9), F.steadyRounds, r(2, { wave: 7 })).lives, 9, 'another wave never joins');
});

test('steadyJoin: a defeat in some rounds reads „knapp · Niederlage möglich“', () => {
  const rounds = [];
  let shown = steadyJoin(rounds, r(5), F.steadyRounds, null);
  shown = steadyJoin(rounds, r(16, { fatal: true }), F.steadyRounds, shown);
  assert.equal(shown.fatal, true);
  assert.equal(shown.low, 5);
  assert.equal(forecastHead(shown, 16), 'Prognose: knapp · Niederlage möglich');
  assert.equal(callCost(shown), 'jetzt ✗ Niederlage möglich');
});

/** Eisenkessel after W13 (BOTH_E), towers taken down until the waiting forecast costs lives: a close wave. */
function closeState() {
  // Tross 16.12. (wagons in W9 and W12, shields in W10): W13 is no longer close, W14 is.
  const s = playBot(BOTH_E, { mapId: 'eisenkessel', rules: 'campaign', spend: true, grow: true, untilWave: 13 });
  for (let i = 0; i < 12; i++) {
    const j = forecastStart(s);
    while (!forecastStep(j, 1000));
    if (forecastResult(s, j).lives > 0) break;
    const tw = [...s.buildings].reverse().find((b) => CONFIG.buildings[b.type].tower);
    applyAction(s, { type: 'demolish', id: tw.id });
  }
  return s;
}

/** Plays the build phase like the frame loop (60 frames/s, forecast in slices) and lists the shown texts per second. */
function watch(s, seconds) {
  const run = createForecastRun({ state: () => s, titleOpen: () => false, advise: () => false, coverAdvice: () => null, crossbowFix: () => null,
    steerTrial: () => {}, jump: () => false });
  const frameMs = F.frameMs;
  F.frameMs = 1e3; // CEO 16.12.: the test checks rounds, not time budgets (loaded CI runners)
  const heads = [], calls = [];
  try {
    let acc = 0;
    for (let frame = 1; frame <= seconds * 60 && s.phase === 'build'; frame++) {
      acc += 1 / 60;
      while (acc >= 1 / CONFIG.sim.tickRate) { step(s, 1 / CONFIG.sim.tickRate); acc -= 1 / CONFIG.sim.tickRate; }
      run.updateForecast(frame / 60);
      if (frame % 60) continue;
      const f = run.nextForecast(), c = run.callForecast();
      if (f) heads.push(forecastHead(f, s.lives));
      if (c) calls.push(callCost(c) ?? '–');
    }
  } finally { F.frameMs = frameMs; }
  return { heads, calls };
}

/** True when a text comes back after another one stood in between (A → B → A). */
const flips = (list) => list.some((x, i) => i > 0 && x !== list[i - 1] && list.slice(0, i - 1).includes(x));

test('Eisenkessel W14, close: without a tap neither the head nor the call price flips back and forth', () => {
  const steady = watch(closeState(), 28);
  assert.ok(steady.calls.length > 20, `the call price is there (${steady.calls.length} s)`);
  assert.equal(new Set(steady.heads).size, 1, steady.heads.join(' | '));
  assert.ok(!flips(steady.calls), steady.calls.join(' | '));
  // the old way (one round, no hold) flipped on the same state – the test catches it
  const keep = [F.steadyRounds, F.steadyLives];
  Object.assign(F, { steadyRounds: 1, steadyLives: 0 });
  try {
    assert.ok(flips(watch(closeState(), 28).calls), 'one round at a time flips');
  } finally { [F.steadyRounds, F.steadyLives] = keep; }
});
