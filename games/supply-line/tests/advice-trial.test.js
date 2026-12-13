// CEO 2026-12-02 (Codex review): before the wave preview shows a build advice, it plays the wave with that build on
// a copy. The advice stands only when the forecast is better then (fewer lost lives). QA case: Kohlental before
// wave 8 with 7 crossbows and 554 gold.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playBot } from './helpers.js';
import { forecastRun, fireStep } from '../src/sim/forecast.js';
import { coverageHint } from '../src/sim/breach.js';
import { ammoBalance } from '../src/sim/supply.js';
import { trialRun, trialSpot, trialState, trialBetter, trialSteps, checkedStep } from '../src/sim/trial.js';
import { coverStep, livesCause, NO_STEP } from '../src/wavebar.js';
import { def } from '../src/sim/network.js';

const CHAIN = [['sawmill', 11, 7], ['boltshop', 10, 9], ['sawmill', 12, 8], ['boltshop', 10, 10], ['sawmill', 11, 8], ['boltshop', 6, 9]];
const BOWS = [['crossbow', 9, 5], ['crossbow', 8, 10], ['crossbow', 7, 6], ['crossbow', 10, 11], ['depot', 7, 11],
  ['crossbow', 5, 11], ['crossbow', 12, 6], ['crossbow', 6, 6]];

/** Kohlental campaign, Normal, build phase before wave 8: 7 crossbows, `chains` chain buildings, 554 gold (QA state). */
function qaState(chains) {
  const s = playBot([...CHAIN.slice(0, chains), ...BOWS], { mapId: 'kohlental', rules: 'campaign', untilWave: 7 });
  s.gold = 554;
  return s;
}

/**
 * The preview's tower advice for state s, as main.js builds it: the wanted step (reach advice, else the firepower
 * step of a forecast with lost lives, 'chain' when the bolts cannot feed a crossbow), proved by a trial (checkedStep).
 * Returns { base, shown: [steps the preview shows] }.
 */
function previewAdvice(s) {
  const base = forecastRun(s);
  const cover = coverageHint(s);
  const fix = ammoBalance(s, 'crossbow', base.needs)?.fix ?? null;
  const green = base.ok && !(base.lives > 0);
  const first = !base.ok && (base.lives > 0 || base.level === 'low');
  let want = null;
  if (!green && !first) {
    want = ['crossbow', 'tower', 'upgrade'].includes(cover?.advice) ? cover.advice : base.lives > 0 ? fireStep(s) : null;
    if (want === 'crossbow' && fix) want = 'chain';
  }
  const checked = want ? checkedStep(s, base, want, fix) : null;
  const supply = { ok: base.lives > 0 ? false : base.ok, short: !base.ok, lives: base.lives, level: base.lives > 0 ? 'low' : base.level ?? null, forecast: true };
  const shown = [];
  if (cover) {
    const step = coverStep({ ...cover, ...(fix && cover.advice === 'crossbow' ? { ammoFix: fix } : {}), ...(want && ['crossbow', 'tower', 'upgrade'].includes(cover.advice) ? { checked } : {}) }, supply);
    if (['crossbow', 'tower', 'upgrade', 'chain'].includes(step.advice)) shown.push(step.advice);
  }
  if (base.lives > 0 && base.ok && checked) shown.push(checked);
  return { base, want, checked, shown, fix };
}

test('QA state Kohlental before wave 8: every advice the preview shows makes the forecast better', () => {
  let shownAny = 0;
  for (const chains of [2, 4, 6]) {
    const s = qaState(chains);
    assert.equal(s.phase, 'build');
    assert.equal(s.wave, 7);
    assert.equal(s.buildings.filter((b) => b.type === 'crossbow').length, 7);
    const { base, shown, fix } = previewAdvice(s);
    for (const st of shown) {
      const t = trialRun(s, st, st === 'chain' ? fix : null);
      assert.ok(trialBetter(base, t), `${chains} Ketten-Gebäude, Rat ${st}: Prognose ${base.lives} ♥ → ${t?.lives} ♥`);
      shownAny++;
    }
  }
  assert.ok(shownAny > 0, 'the QA states show at least one advice');
});

test('an advice that makes the forecast worse is not shown', () => {
  // 6 chain buildings: the forecast loses 2 ♥; an upgrade of the best tower would lose more (measured 3 ♥).
  const s = qaState(6);
  const base = forecastRun(s);
  assert.ok(base.lives > 0 && base.ok, `Prognose −${base.lives} ♥`);
  const up = trialRun(s, 'upgrade');
  assert.ok(!trialBetter(base, up), 'the upgrade does not help here');
  // offered alone, the upgrade is dropped; the crossbow that helps is shown
  assert.equal(checkedStep(s, base, 'upgrade'), null);
  assert.equal(checkedStep(s, base, 'crossbow'), 'crossbow');
  const cover = { seconds: 10, goal: 12, low: false, level: 'fair', advice: 'upgrade', gold: null };
  assert.deepEqual(coverStep({ ...cover, checked: null }, { ok: false, lives: 2, level: 'low', forecast: true }), { advice: null, gold: null });
});

test('the trial builds where the advice means it and changes nothing in the real state', () => {
  const s = qaState(4);
  const before = JSON.stringify(s);
  const spot = trialSpot(s, 'crossbow');
  assert.ok(spot);
  const copy = trialState(s, 'crossbow');
  assert.equal(JSON.stringify(s), before, 'the live state stays as it is');
  assert.equal(copy.gold, s.gold, 'the trial copy keeps the gold (the price stands in the advice)');
  const added = copy.buildings.filter((b) => !s.buildings.some((x) => x.id === b.id));
  assert.equal(added.length, 1);
  assert.deepEqual([added[0].type, added[0].col, added[0].row], ['crossbow', spot.col, spot.row]);
  const chain = trialState(s, 'chain', { types: ['sawmill', 'boltshop'], counts: [1, 1], cost: 60 });
  assert.deepEqual(chain.buildings.filter((b) => !s.buildings.some((x) => x.id === b.id)).map((b) => b.type), ['sawmill', 'boltshop', 'crossbow']);
  const up = trialState(s, 'upgrade');
  assert.ok(up.buildings.some((b) => def(b.type).tower && (b.ups?.[0] || b.ups?.[1])));
});

test('trial rules: fewer lives or no longer lost is better; the order of steps', () => {
  assert.equal(trialBetter({ lives: 3 }, { lives: 2 }), true);
  assert.equal(trialBetter({ lives: 3 }, { lives: 3 }), false);
  assert.equal(trialBetter({ lives: 18, fatal: true }, { lives: 15, fatal: false }), true);
  assert.equal(trialBetter({ lives: 3 }, null), false);
  assert.deepEqual(trialSteps('crossbow'), ['crossbow', 'upgrade']);
  assert.deepEqual(trialSteps('chain'), ['chain', 'upgrade']);
  assert.deepEqual(trialSteps('upgrade'), ['upgrade']);
  assert.deepEqual(trialSteps('depot'), []);
});

test('preview texts follow the trial: running, no step, proved step', () => {
  const cover = { seconds: 10, goal: 12, low: false, level: 'fair', advice: 'crossbow', gold: { gold: 554, towers: 11, tower: false, depot: false } };
  const red = { ok: false, short: false, lives: 2, level: 'low', forecast: true };
  assert.deepEqual(coverStep({ ...cover, checked: undefined }, red), { advice: null, gold: null });
  assert.deepEqual(coverStep({ ...cover, checked: 'crossbow' }, red), { advice: 'crossbow', gold: cover.gold });
  assert.deepEqual(coverStep({ ...cover, checked: 'upgrade' }, red), { advice: 'upgrade', gold: null });
  const f = { ok: true, lives: 2 };
  assert.equal(livesCause(f, undefined), 'Munition reicht · Türme zu schwach');
  assert.equal(livesCause(f, null), NO_STEP);
  assert.match(livesCause(f, 'upgrade'), /baue Türme am Pfad aus$/);
  const main = ['main.js', 'supplypreview.js', 'forecastrun.js'].map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).join('\n');
  assert.match(main, /const step = gold \? undefined : tell \? checkedNow\(\) : undefined;/); // UX-Pass U4: no step on Normal/Eisern
  assert.match(main, /updateTrial\(F\.frameMs - \(performance\.now\(\) - t0\)\)/);
});
