// QA 09.12. (Polarnacht W25, Probe „Meisterstufe im Finale“): the wide line lost the finale, and both the preview
// („Dampfmörser leer – Nachschub kommt nicht an“) and the defeat window („zu wenig Bolzen“) blamed the supply. The hard
// line has the same supply and holds. Measured cause: the second Dampfkoloss falls near the gate (path 70 instead of
// 33) and its 12 swarms run through. Armour took 2 % of the damage, so it is not the cause either.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { recordLeak, recordWave, ensureStats } from '../src/sim/stats.js';
import { broodCause, broodLine, broodAct, breachReport } from '../src/sim/breach.js';
import { forecastRun } from '../src/sim/forecast.js';
import { previewVerdict } from '../src/wavebar.js';
import { playBot, masterTier } from './helpers.js';
import { BRIDGE_P } from './bots-polar.js';

test('brood rule: lives of a boss brood count for the boss; at least half the lost lives make it the cause', () => {
  const s = createState(1, 'kohlental', 'normal', 'campaign');
  ensureStats(s);
  s.wave = 3;
  recordLeak(s, 'swarm', 4, 'colossus');
  recordLeak(s, 'runner', 2);
  assert.deepEqual(s.stats.waveBrood, { colossus: 4 });
  assert.equal(s.stats.livesBy.swarm, 4, 'the swarm still counts as the enemy that leaked');
  const b = broodCause(s, 6);
  assert.equal(b.boss, 'colossus');
  assert.equal(b.n, 12, 'the colossus releases 12 swarms');
  assert.equal(b.lives, 4);
  assert.deepEqual(b.hard, ['Splitter', 'Durchschlag'], 'a campaign map without the Meisterstufe: tier 2 of the heavy paths');
  assert.equal(b.fire, false, 'Kohlental: chain C is closed – no flamer in the step');
  assert.doesNotMatch(broodAct(b), /Flammenwerfer/);
  assert.match(broodAct({ ...b, fire: true }), /Oder ein Flammenwerfer am Tor verbrennt die Brut\.$/);
  assert.match(broodLine(b), /^Dampfkoloss fällt zu spät: 12 Schwärme laufen durch$/);
  assert.equal(broodCause(s, 9), null, '4 of 9 lives is not the cause');
  recordWave(s);
  assert.deepEqual(s.stats.history.at(-1).brood, { colossus: 4 }, 'the wave entry keeps the brood');
  assert.deepEqual(s.stats.waveBrood, {}, 'the next wave starts at zero');
  assert.equal(broodCause(s, 6)?.lives, 4, 'after the wave the entry answers');
});

test('Polarnacht W25 wide line: preview and defeat window name the late colossus and the heavy tiers', () => {
  const base = { mapId: 'polarnacht', rules: 'campaign', spend: true, tierCap: 2, each: masterTier(1) };
  const before = playBot(BRIDGE_P, { ...base, untilWave: 24 });
  const f = forecastRun(before);
  assert.ok(f.lives > 0 && f.brood, `forecast: −${f.lives} ♥, brood ${JSON.stringify(f.brood)}`);
  assert.equal(f.brood.boss, 'colossus');
  assert.deepEqual(f.brood.hard, ['Großkaliber', 'Scharfschütze'], 'tier 3 is open here');
  assert.equal(previewVerdict(null, { lives: f.lives, brood: f.brood }).text, `✗ Dampfkoloss fällt zu spät · −${f.lives} ♥`);
  const end = playBot(BRIDGE_P, base);
  assert.equal(end.phase, 'lost');
  const r = breachReport(end);
  assert.equal(r.reason, 'brood', r.title);
  assert.equal(r.title, 'Durchbruch: Dampfkoloss fiel zu spät');
  // Probe „Feuer am Osttor“: chain C is open here, so the flamer follows as the second way
  assert.match(r.text, /^Der Dampfkoloss fiel nah am Tor\. Seine 12 Schwärme kosteten \d+ ♥\. Schwere Treffer holen ihn früher vom Weg: „Großkaliber“, „Scharfschütze“\. Ein Flammenwerfer am Tor verbrennt die Brut, aber das Öl taut erst 2 Wellen nach dem Bau der Pumpe\.$/); // frozen oil, no pump (Stufe 2)
  // The hard line has the same supply and holds: its forecast names no brood.
  const hard = forecastRun(playBot(BRIDGE_P, { ...base, each: masterTier(0), untilWave: 24 }));
  assert.equal(hard.brood ?? null, null, `hard line: −${hard.lives} ♥`);
});
