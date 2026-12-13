// QA 2026-12-02 (Kohlental W8): an advice of the wave preview never makes the forecast worse. A green forecast
// gives no tower advice („knapp“ stays as info); a tower advice first checks that the bolts carry the new tower.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playBot } from './helpers.js';
import { ammoBalance } from '../src/sim/supply.js';
import { coverStep, chainFirst, livesCause } from '../src/wavebar.js';

const FAIR = { seconds: 10, goal: 12, low: false, level: 'fair', advice: 'crossbow', gold: { gold: 554, towers: 11, tower: false, depot: false } };
const FIX = { types: ['sawmill', 'boltshop'], counts: [1, 1], gain: 30, cost: 60 };

test('green forecast: no tower advice and no idle gold, only „knapp“ as info', () => {
  const green = { ok: true, short: false, forecast: true, text: 'Prognose: ✓ hält' };
  assert.deepEqual(coverStep(FAIR, green), { advice: null, gold: null });
  assert.deepEqual(coverStep({ ...FAIR, advice: 'upgrade', gold: null }, green), { advice: null, gold: null });
  // a depot grows the network and costs no ammo: it stays
  assert.equal(coverStep({ ...FAIR, low: true, level: 'low', advice: 'depot' }, green).advice, 'depot');
  // without a forecast (it still runs) the old advice stays
  assert.equal(coverStep(FAIR, { ok: true }).advice, 'crossbow');
});

test('a tower advice checks the bolts first: too few → factories, then the crossbow', () => {
  const red = { ok: false, short: false, lives: 3, level: 'low', forecast: true };
  const step = coverStep({ ...FAIR, ammoFix: FIX }, red);
  assert.equal(step.advice, 'chain');
  assert.equal(step.gold, null);
  assert.equal(step.text, 'Zuerst +1 Sägewerk, +1 Werkstatt (60 Gold), dann eine Armbrust');
  assert.equal(coverStep(FAIR, red).advice, 'crossbow'); // enough bolts: the crossbow
  assert.equal(chainFirst({ types: ['sawmill'], counts: [3], cost: 90 }, true), 'zuerst +3 Sägewerke (90 Gold), dann eine Armbrust');
  const f = { ok: true, lives: 3 };
  assert.equal(livesCause(f, 'crossbow', false, FIX), 'Türme zu schwach, Bolzen knapp: zuerst +1 Sägewerk, +1 Werkstatt (60 Gold), dann eine Armbrust');
  assert.match(livesCause(f, 'crossbow', false, null), /^Munition reicht · Türme zu schwach: baue eine Armbrust/);
});

test('real chain: one sawmill and one bolt shop cannot feed another crossbow next to six', () => {
  const s = playBot([['sawmill', 23, 11], ['boltshop', 20, 9], ['crossbow', 18, 8], ['crossbow', 25, 8], ['crossbow', 21, 6],
    ['crossbow', 18, 11], ['crossbow', 25, 11], ['crossbow', 22, 6]], { mapId: 'kupferschlucht', rules: 'campaign', untilWave: 3 });
  const bal = ammoBalance(s, 'crossbow');
  assert.ok(bal.withNew > bal.made, `${bal.withNew} > ${bal.made}`);
  assert.ok(bal.fix?.types.length > 0);
  assert.match(chainFirst(bal.fix), /^Zuerst \+\d .+ \(\d+ Gold\), dann eine Armbrust$/);
});

test('main and ui use the checked advice', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/supplypreview.js', import.meta.url), 'utf8');
  // UX-Pass U4: Normal and Eisern get the reach hint without a build step (plainCover).
  assert.match(main, /advise\(\) \? coverView\(\) : plainCover\(coverView\(\)\), countChange/);
  // CEO 2026-12-02: the step is the one the trial proved (advice-trial.test.js); 'chain' carries the factory fix.
  assert.match(main, /livesCause\(f, step, !!cover\.shown\?\.low, step === 'chain' \? crossbowFix\(\) : null\)/);
  const ui = (readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8') + readFileSync(new URL('../src/previewview.js', import.meta.url), 'utf8'));
  assert.match(ui, /step\.text \?\? COVER_ADVICE\[step\.advice\]/);
});
