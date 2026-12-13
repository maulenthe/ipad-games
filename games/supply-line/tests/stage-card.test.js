// QA 2026-11-30 (Kupferschlucht): 1. The warning line never covers the stage card („Verstanden“ stays free).
// 2. A new stage card is read in the build phase: it is the second page of the wave report and the
// build countdown stands until the player taps „Verstanden“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { alertLift } from '../src/ui.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { stepWaves as tick } from '../src/sim/waves.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the warning line moves above an open card at the bottom left', () => {
  // 1180×820: line 44 px high, 114 px over the bottom; stage card 340 × 200 px, 112 px over the bottom.
  const line = { x: 14, y: 820 - 114 - 44, w: 300, h: 44 };
  const card = { x: 12, y: 820 - 112 - 200, w: 340, h: 200 };
  const bottom = alertLift(line, [card], 820);
  assert.equal(bottom, 112 + 200 + 8);
  const lifted = { ...line, y: 820 - bottom - 44 };
  assert.ok(lifted.y + lifted.h <= card.y, 'the line ends above the card');
});

test('without a card (or with the card moved up) the line stays in its place', () => {
  const line = { x: 14, y: 662, w: 300, h: 44 };
  assert.equal(alertLift(line, [null, null], 820), null);
  assert.equal(alertLift(line, [{ x: 12, y: 70, w: 330, h: 180 }], 820), null);
});

test('the tutorial card counts too, the highest card wins', () => {
  const line = { x: 14, y: 662, w: 300, h: 44 };
  const coach = { x: 14, y: 600, w: 330, h: 112 };
  const stage = { x: 12, y: 500, w: 340, h: 208 };
  assert.equal(alertLift(line, [stage, coach], 820), 820 - 500 + 8);
});

test('ui: the stage card queues behind the report as its second page and the line is lifted', () => {
  const ui = read('src/ui.js') + read('src/infopanel.js');
  assert.match(ui, /function queueUnlock\(stage, front = false\)/);
  assert.ok(!/class: 'rp-next' \}/.test(ui), 'Clean-Pass: no second entry in the report – only the wave button');
  assert.match(ui, /stagePending,/);
  assert.match(ui, /liftAlert\(\);/);
  assert.match(ui, /box\(unlockCard\), box\(coach\)/);
  assert.match(ui, /if \(info\.classList\.contains\('hidden'\)\) host\.tuckReport\(\);/);
});

test('main: the countdown stands while a stage card is open or waits', () => {
  const main = read('src/main.js') + read('src/coachflow.js'); // Code-Atlas Scheibe 25
  // Erstspieler-Pass 2026-12-03: … or in the guided first match (first-match.test.js)
  assert.match(main, /const hold = state\.phase === 'build' && \(ui\.stagePending\(\) \|\|/);
});

test('sim: a held countdown does not start the wave, released it does', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  applyAction(s, { type: 'hold', on: true });
  const before = s.countdown;
  for (let i = 0; i < 60 * 40; i++) tick(s, 1 / 60);
  assert.equal(s.phase, 'build');
  assert.equal(s.countdown, before);
  applyAction(s, { type: 'hold', on: false });
  for (let i = 0; i < 60 * (before + 1); i++) tick(s, 1 / 60);
  assert.notEqual(s.phase, 'build');
});

test('Clean-Pass: the stage card does not repeat „Countdown steht“ of the wave button; an open card folds the preview', () => {
  const ui = read('src/ui.js') + read('src/infopanel.js');
  assert.doesNotMatch(ui, /Der Countdown wartet auf dich\./);
  assert.doesNotMatch(read('style.css'), /unlock-hold/);
  assert.match(read('style.css'), /#ui\.card-open > \.preview \{ display: none; \}/);
  assert.match(ui, /root\.classList\.toggle\('card-open'/);
});

// QA 2026-11-30 (Kohlental, Welle 8): a stage card never opens while a wave runs.
test('ui: stage cards wait for the build phase, oldest first', () => {
  const ui = read('src/ui.js') + read('src/infopanel.js');
  const main = read('src/main.js');
  assert.match(ui, /if \(waveRunning\) \{ addWaiting\(stage\); return; \}/);
  assert.match(ui, /function setWaveRunning\(on\)/);
  assert.match(ui, /addWaiting\(shownStage, true\)/); // an open card closes at the wave start and comes back first
  assert.match(ui, /function releaseUnlock\(\) \{\s*if \(waiting\.length && !waveRunning && report\.classList\.contains\('hidden'\) && unlockCard\.classList\.contains\('hidden'\)\)/);
  assert.match(main, /ui\.setWaveRunning\(state\.phase === 'wave'\)/);
  assert.match(main, /ui\.releaseUnlock\(\);/);
});
