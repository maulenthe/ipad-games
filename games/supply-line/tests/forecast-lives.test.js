// QA 2026-12-02 (Kohlental W6/W7): the forecast showed green „Nachschub reicht“, the wave then cost 2 and 5 ♥.
// Green must mean „I hold this wave“: the forecast counts the lives and names cause and step.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot, DT } from './helpers.js';
import { step } from '../src/sim/state.js';
import { startWave } from '../src/sim/waves.js';
import { forecastRun, fireStep } from '../src/sim/forecast.js';
import { forecastLine, livesCause, previewVerdict } from '../src/wavebar.js';
import { moreWarn } from '../src/ui.js';
import { CONFIG } from '../src/config.js';

// The forecast states (2 crossbows, wave 4) were measured without ranks (CEO 05.12. rollout); this file checks the lines.
CONFIG.maps.kohlental.veterans = false;
CONFIG.maps.kohlental.bonds = false;

// One chain, only two crossbows: the bolts last, the firepower does not.
const TWO = [['sawmill', 11, 7], ['boltshop', 10, 9], ['crossbow', 9, 5], ['crossbow', 8, 10]];
const opts = (untilWave) => ({ mapId: 'kohlental', rules: 'campaign', untilWave });

function livesOfWave(s) {
  const l0 = s.lives;
  startWave(s);
  while (s.phase === 'wave') step(s, DT);
  return l0 - Math.max(0, s.lives);
}

test('Prognose zählt die Leben der nächsten Welle wie die echte Welle', () => {
  const s = playBot(TWO, opts(3));
  const f = forecastRun(s);
  assert.equal(f.ok, true, 'der Nachschub reicht');
  assert.ok(f.lives > 0, 'die Welle kostet Leben');
  assert.equal(f.fatal, false);
  assert.equal(f.lives, livesOfWave(s));
});

test('Prognose mit Lebensverlust: rot, Grund Feuerkraft, ein Schritt', () => {
  const s = playBot(TWO, opts(3));
  const f = forecastRun(s);
  assert.equal(forecastLine(f), `Prognose: −${f.lives} ♥`);
  assert.equal(fireStep(s), 'crossbow');
  assert.equal(livesCause(f, fireStep(s)), 'Nachschub reicht · zu wenig Feuerkraft: baue eine Armbrust mehr am Pfad');
  assert.match(livesCause(f, 'crossbow', true), /zu wenig Reichweite/);
  // The folded line warns with the cause and the lives (UX-Pass U4), not with „Nachschub“.
  const v = previewVerdict(null, { ok: false, short: false, lives: f.lives, level: 'low', forecast: true });
  assert.deepEqual(v, { level: 'low', text: `✗ Feuerkraft fehlt · −${f.lives} ♥` });
  // „Mehr Gegner: mehr Munition nötig“ stays for an ammo shortage only.
  assert.equal(moreWarn({ count: 30, diff: 8, ratio: 1.5 }, { forecast: true, ok: false, short: false }), false);
  assert.equal(moreWarn({ count: 30, diff: 8, ratio: 1.5 }, { forecast: true, ok: false, short: true }), true);
});

test('Prognose: Niederlage, wenn die Welle alle Leben kostet', () => {
  const s = playBot(TWO, opts(4));
  const f = forecastRun(s);
  assert.equal(f.fatal, true);
  assert.equal(forecastLine(f), 'Prognose: Niederlage');
});

test('Ohne Gold für einen Turm rät die Prognose zum Ausbau', () => {
  const s = playBot(TWO, opts(3));
  s.gold = 10;
  assert.equal(fireStep(s), 'upgrade');
});

test('Grün nur ohne Lebensverlust', () => {
  const s = playBot(TWO, opts(2));
  const f = forecastRun(s);
  assert.equal(f.lives, 0);
  assert.equal(forecastLine(f), 'Prognose: Nachschub reicht');
  assert.equal(livesCause(f, 'crossbow'), null);
});
