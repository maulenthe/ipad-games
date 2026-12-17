// QA 2026-12-02 (Kupferschlucht W3): the wave preview forecasts the supply of the next wave with the current
// towers and upgrades, instead of only reporting how the last wave went.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot, DT } from './helpers.js';
import { step } from '../src/sim/state.js';
import { startWave } from '../src/sim/waves.js';
import { supplyCheck } from '../src/sim/stats.js';
import { forecastRun, forecastStart, forecastStep, forecastResult, forecastKey, forecastable } from '../src/sim/forecast.js';
import { supplyAdvice } from '../src/netplan.js';
import { applyAction } from '../src/sim/actions.js';
import { buildingAt } from '../src/sim/buildings.js';
import { forecastLine, needLine, livesCause, FORECAST_OK_HINT } from '../src/wavebar.js';
import { CONFIG } from '../src/config.js';
import { moreWarn } from '../src/ui.js';
import { serialize } from '../src/sim/save-format.js';

// One sawmill and one bolt shop for six crossbows on Kupferschlucht: enough for the first waves, too little later.
const THIN = [['sawmill', 23, 11], ['boltshop', 20, 9], ['crossbow', 18, 8], ['crossbow', 25, 8], ['crossbow', 21, 6],
  ['crossbow', 18, 11], ['crossbow', 25, 11], ['crossbow', 22, 6]];
const opts = (untilWave) => ({ mapId: 'kupferschlucht', rules: 'campaign', untilWave });

function upgradeAll(s) {
  s.gold += 2000;
  for (const [c, r] of [[18, 8], [25, 8], [21, 6], [18, 11]]) {
    const b = buildingAt(s, c, r);
    for (const p of [0, 0, 1, 1]) assert.ok(applyAction(s, { type: 'upgradeTower', id: b.id, path: p }).ok);
  }
}

// QA-SOFORT 15.12. (Vorposten): the forecast is the match when you do nothing – the build phase runs out first.
function playWave(s) {
  s.hold = false;
  const wave = s.wave + 1;
  while (s.wave < wave || s.phase === 'wave') step(s, DT);
  return supplyCheck(s);
}

test('Prognose: gleiche leere Türme wie die echte Welle, Zustand unverändert', () => {
  const s = playBot(THIN, opts(5));
  upgradeAll(s);
  const before = serialize(s);
  const f = forecastRun(s);
  assert.equal(serialize(s), before, 'die Prognose verändert den Spielstand nicht');
  assert.equal(f.forecast, true);
  assert.equal(f.wave, s.wave + 1);
  const real = playWave(s);
  assert.equal(f.ok, real.ok);
  assert.equal(f.lost, real.lost);
  assert.equal(f.count, real.count);
});

test('Prognose mit Mangel: Bedarf über der Herstellung, Rat zur Produktion, Zahlen-Zeile', () => {
  const s = playBot(THIN, opts(5));
  upgradeAll(s);
  // the call-now copy (same shape as the forecast): right after the wave the stocks are empty – a shortage with ♥
  const job = forecastStart(s, { now: true });
  while (!forecastStep(job, 1000));
  const f = forecastResult(s, job);
  assert.equal(f.ok, false);
  assert.equal(f.ammo, 'bolts');
  assert.ok(f.demand.need > f.demand.made, `Bedarf ${f.demand.need} > Herstellung ${f.demand.made}`);
  assert.match(supplyAdvice(s, f), /^Zu wenig Bolzen: (baue |\+\d)/);
  // QA 2026-12-02 (Kohlental W6/W7): this wave also costs lives – they lead, the empty share follows.
  assert.ok(f.lives > 0);
  assert.equal(forecastLine(f), `Prognose: −${f.lives} ♥`);
  // QA-SOFORT 14.12. (Eisgang W23): the line names the good, as the folded verdict does.
  assert.equal(livesCause(f, 'crossbow'), 'Bolzen fehlen – deine Kette macht zu wenig');
  const noLives = { ...f, lives: 0 };
  assert.match(forecastLine(noLives), /^Prognose: \d+ % leer$/);
  // QA 2026-12-02: the title fits one line beside „Zeigen ›“ at 1180 × 820.
  assert.ok(forecastLine(noLives).length <= 20);
  assert.ok(forecastLine(f).length <= 20);
  assert.match(needLine(f.demand), /^Braucht ca\. \d+ Bolzen\/min, du machst \d+$/);
  // „Mehr Gegner“ warns only with a forecast that shows empty towers.
  const more = { count: 40, diff: 8, ratio: 1.3 };
  assert.equal(moreWarn(more, { forecast: true, ok: false }), true);
  assert.equal(moreWarn(more, { forecast: true, ok: true }), false);
  assert.equal(moreWarn(more, { ok: false }), false, 'ohne Prognose keine Pauschal-Warnung');
});

// QA-SOFORT 15.12. (Vorposten W17: „−11 ♥“ right after the wave, „✓“ 20 s later without a build): right after a wave
// the stocks are empty. The forecast waits out the build phase; only the call-now copy (the call button) pays for it.
test('Prognose wartet die Bauphase ab: direkt nach der Welle kein falscher Alarm, „jetzt rufen“ kostet', () => {
  const s = playBot(THIN, opts(5));
  upgradeAll(s);
  assert.equal(s.countdown, CONFIG.waves.buildSeconds, 'Beginn der Bauphase');
  const wait = forecastRun(s);
  const job = forecastStart(s, { realOnly: true, now: true });
  while (!forecastStep(job, 1000));
  const now = forecastResult(s, job);
  assert.equal(wait.lives, 0, 'abwarten hält');
  assert.ok(now.lives > 0, `jetzt rufen kostet ${now.lives} ♥`);
  assert.equal(FORECAST_OK_HINT, 'mit deinen Türmen, wenn du die Bauphase abwartest');
});

test('Prognose ohne Mangel: grün „Nachschub reicht“, keine Zahlen-Zeile', () => {
  const s = playBot(THIN, opts(2));
  const f = forecastRun(s);
  assert.equal(f.ok, true);
  assert.equal(forecastLine(f), 'Prognose: ✓ hält');
  assert.equal(needLine(f.demand), null);
  assert.equal(needLine({ good: 'bolts', need: 50, made: 60 }), null);
});

test('Prognose in Scheiben: Ergebnis gleich, Schlüssel ändert sich mit dem Ausbau', () => {
  const s = playBot(THIN, opts(5));
  const key = forecastKey(s);
  const job = forecastStart(s);
  let slices = 0;
  while (!forecastStep(job, 20)) slices++;
  assert.ok(slices > 5, 'die Welle läuft über viele Scheiben');
  assert.deepEqual(forecastResult(s, job), forecastRun(s));
  upgradeAll(s);
  assert.notEqual(forecastKey(s), key);
});

// QA-SOFORT 17.12. (Rostfluss W1 without a tower: the warning came only after the first loss): the forecast runs from
// the build phase before wave 1 on.
test('Prognose schon vor Welle 1, keine in einer Welle', () => {
  const s = playBot([], { ...opts(0), maxSeconds: 1 });
  assert.equal(forecastable(s), true);
  const w = playBot(THIN, opts(2));
  startWave(w);
  assert.equal(forecastable(w), false);
  assert.equal(forecastStart(w), null);
});
