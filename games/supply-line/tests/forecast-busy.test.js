// QA-Spaß 16.12. (Gletscher W20, v0.359.10): after the flak was built the preview still said „10 von 16 ♥ · Flak ›“ for
// 1–4 s („I nearly set a fifth flak“), and the call button kept the old „jetzt ✗ −7 bis −8 ♥“ beside the new „✓ hält“.
// While a change of the player is measured, the old head stays grey with „rechnet neu …“ and the call price waits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playBot } from './helpers.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt } from '../src/sim/buildings.js';
import { createForecastRun } from '../src/forecastrun.js';
import { createSupplyPreview } from '../src/supplypreview.js';
import { callGate, previewVerdict } from '../src/wavebar.js';
import { CONFIG } from '../src/config.js';

const THIN = [['sawmill', 23, 11], ['boltshop', 20, 9], ['crossbow', 18, 8], ['crossbow', 25, 8], ['crossbow', 21, 6],
  ['crossbow', 18, 11], ['crossbow', 25, 11], ['crossbow', 22, 6]];

function run(s) {
  return createForecastRun({ state: () => s, titleOpen: () => false, advise: () => false, coverAdvice: () => null, crossbowFix: () => null,
    steerTrial: () => {}, jump: () => false });
}

/** Steps the forecast run like the frame loop (checkSeconds apart) until the call price is there. */
function settle(r, t0) {
  // CEO 16.12.: on a loaded CI runner one slice can eat the whole 4 ms frame, so the refresh (every 12 steps here,
  // 180 real frames on the iPad) restarts the job before the call price gets any time. The test checks keys, not budgets.
  const frameMs = CONFIG.forecast.frameMs;
  CONFIG.forecast.frameMs = 1e3;
  let now = t0;
  try {
    for (let i = 0; i < 20000 && !r.callForecast(); i++) { now += CONFIG.forecast.checkSeconds; r.updateForecast(now); }
  } finally { CONFIG.forecast.frameMs = frameMs; }
  return now;
}

test('a build or upgrade hides the old forecast and the old call price until both are measured again', () => {
  const s = playBot(THIN, { mapId: 'kupferschlucht', rules: 'campaign', untilWave: 5 });
  s.hold = true;
  const r = run(s);
  let now = settle(r, 0);
  const before = r.nextForecast();
  assert.ok(before && r.callForecast(), 'forecast and call price are there');
  assert.equal(r.fc.shownKey, r.fc.key);

  s.gold += 500;
  assert.ok(applyAction(s, { type: 'upgradeTower', id: buildingAt(s, 18, 8).id, path: 0 }).ok);
  now += CONFIG.forecast.checkSeconds;
  r.updateForecast(now);
  assert.notEqual(r.fc.shownKey, r.fc.key, 'the new build is measured');
  assert.equal(r.callForecast(), null, 'no call price of the state before the build');

  const sp = createSupplyPreview({ fc: r.fc, cover: { shown: null }, advise: () => false, crossbowFix: () => null, duelAdvice: () => null,
    slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined, callForecast: r.callForecast })(s);
  assert.equal(sp.level, 'calc', 'the old head is grey');
  assert.equal(sp.text, createSupplyPreview({ fc: { shown: before }, cover: { shown: null }, advise: () => false, crossbowFix: () => null,
    duelAdvice: () => null, slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined })(s).text, 'the old head stays');
  assert.equal(sp.cause, 'rechnet neu …');
  assert.equal(sp.go, null, 'no button to the old advice');
  assert.equal(sp.show, false);
  assert.equal(previewVerdict(null, sp).level, 'wait', 'the folded line says „Prognose rechnet“');
  // POLISH (QA 16.12., Kohlental W9): the old lives bar is grey too – a green bar read as „safe“
  assert.match(readFileSync(new URL('../style.css', import.meta.url), 'utf8'), /\.chip\.supply\.calc \.keep \{ --kc: var\(--muted\); \}/);

  settle(r, now);
  assert.equal(r.fc.shownKey, r.fc.key, 'measured again');
  assert.ok(r.callForecast(), 'the new call price is there');
});

test('a stock refresh keeps the shown forecast and call price (no flicker)', () => {
  const s = playBot(THIN, { mapId: 'kupferschlucht', rules: 'campaign', untilWave: 5 });
  s.hold = true;
  const r = run(s);
  let now = settle(r, 0);
  now += CONFIG.forecast.refreshSeconds + CONFIG.forecast.checkSeconds;
  r.updateForecast(now); // the refresh starts a new run with the same key
  assert.equal(r.fc.shownKey, r.fc.key);
  assert.ok(r.callForecast(), 'the price stays while the refresh runs');
});

test('the call button waits again after a build (forecast key in the gate)', () => {
  const s = { seed: 7, wave: 10, phase: 'build', mapId: 'kohlental', rules: 'campaign', buildings: [{ type: 'crossbow' }] };
  const F = CONFIG.forecast;
  assert.equal(callGate(s, { lives: 7 }, 0, 'a'), null);
  assert.equal(callGate(s, null, F.callWaitMs + 100, 'a'), null, 'the old wait is over');
  assert.equal(callGate(s, null, F.callWaitMs + 200, 'b'), 'wait', 'a build: „Prognose rechnet …“ again');
  assert.equal(callGate(s, null, 2 * F.callWaitMs + 201, 'b'), null, 'at most callWaitMs');
});

// QA 17.12. (Gletscher W10 after „Weiterspielen“, v0.371.0): for ≈ 2 s the folded preview said „✓ hält“ while the call
// button still said „Prognose rechnet …“; then „✓ hält, wenn du wartest“ and „jetzt −4 bis −6 ♥“. The preview waits for
// the call price too.
test('the preview says „Prognose rechnet“ until the call price of the first forecast is there', () => {
  const s = playBot(THIN, { mapId: 'kupferschlucht', rules: 'campaign', untilWave: 5 });
  s.hold = true;
  const r = run(s);
  const frameMs = CONFIG.forecast.frameMs;
  CONFIG.forecast.frameMs = 0; // one slice per frame, no time left for the call copies in the frame the forecast ends
  let now = 0;
  try {
    for (let i = 0; i < 20000 && !r.nextForecast(); i++) { now += CONFIG.forecast.checkSeconds; r.updateForecast(now); }
  } finally { CONFIG.forecast.frameMs = frameMs; }
  assert.ok(r.nextForecast(), 'the forecast is there');
  assert.equal(r.fc.shownKey, r.fc.key);
  assert.equal(r.callForecast(), null, 'the call price is not');
  assert.equal(r.callPending(), true);
  const preview = () => createSupplyPreview({ fc: r.fc, cover: { shown: null }, advise: () => false, crossbowFix: () => null, duelAdvice: () => null,
    slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined, callForecast: r.callForecast, callPending: r.callPending })(s);
  const sp = preview();
  assert.equal(sp.pending, true);
  assert.equal(sp.go, null, 'no button yet');
  assert.equal(previewVerdict(null, sp).level, 'wait', 'the folded line says „Prognose rechnet“, not „✓ hält“');

  settle(r, now);
  assert.ok(r.callForecast(), 'the call price is there');
  assert.equal(r.callPending(), false);
  assert.notEqual(preview().pending, true, 'the forecast shows');
});
