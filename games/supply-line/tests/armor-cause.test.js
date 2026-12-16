// QA 08.12. (Vorposten W12, SOFORT): „Die Vorschau sagt ‚Bolzen fehlen‘, das Endfenster ‚zu wenig Bolzen‘ – die Lösung
// waren aber 4× ‚Durchschlag‘.“ When armour takes most of the damage on armoured enemies, preview and defeat name the
// bouncing hits first and the advice is the upgrade that breaks armour.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { EN } from '../src/lang/en.js';
import { forecastRun } from '../src/sim/forecast.js';
import { forecastAmmoCause, breachReport } from '../src/sim/breach.js';
import { armorCut, summarize, mergeIdle, endTips } from '../src/sim/stats.js';
import { step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { previewVerdict } from '../src/wavebar.js';
import { playBot } from './helpers.js';
import { SPLIT_V } from './bots-vor.js';

// Two networks before wave 12 (3 sappers, 4 beetles), every tower without upgrades: bolts bounce off the beetles.
function bareTowers() {
  const s = playBot(SPLIT_V, { mapId: 'vorposten', rules: 'campaign', spend: 'mixed', untilWave: 11 });
  for (const b of s.buildings) if (b.ups) b.ups = [0, 0];
  s.gold = 400;
  s.netRev++;
  return s;
}

test('armorCut: share of the damage armour took, and the tower type that lost the most', () => {
  assert.equal(armorCut({}), null);
  assert.equal(armorCut({ crossbow: [70, 0] }), null);
  assert.deepEqual(armorCut({ crossbow: [70, 40], mortar: [30, 2] }), { share: 0.42, type: 'crossbow' });
});

test('Vorposten W12 with bare crossbows: preview and defeat name „Bolzen prallen ab“, not „Bolzen fehlen“', () => {
  const s = bareTowers();
  assert.equal(s.phase, 'build');
  const f = forecastRun(s);
  assert.ok(f.lives > 0, `the wave costs lives: ${f.lives}`);
  assert.equal(f.armor?.type, 'crossbow');
  assert.ok(f.armor.share >= CONFIG.breach.armorShare, `share ${f.armor.share}`);
  assert.equal(f.armor.up, 'Durchschlag');
  assert.equal(forecastAmmoCause(s, f), false, 'the supply is not the cause');
  assert.equal(previewVerdict(null, { lives: f.lives, armor: 'Bolzen prallen ab' }).text, `✗ Bolzen prallen ab · −${f.lives} ♥`);
  // play the wave to its end: the defeat window says the same
  applyAction(s, { type: 'startWave' });
  for (let i = 0; i < 20000 && s.phase === 'wave'; i++) step(s, 0.05);
  assert.equal(s.phase, 'lost');
  const r = breachReport(s);
  assert.equal(r.title, 'Durchbruch: Bolzen prallen ab');
  assert.match(r.text, /Panzerung schluckte \d+ % des Schadens deiner Armbrüste/);
  assert.match(r.text, /„Durchschlag“ an deinen Armbrüsten/);
  assert.equal(r.reason, 'power', 'the gold line of the end window stays (Ausbauten)');
  // QA-SOFORT 16.12. (Polarnacht W16): the free gold joins the armour step, never as „Baue 6 Armbrüste“; no second line.
  const m = summarize(s);
  assert.ok(m.idle?.towers > 0, 'gold for crossbows was left');
  const box = mergeIdle(r, m.idle).text;
  assert.doesNotMatch(box, /\d+ Armbrüste|eine Armbrust/);
  assert.match(box, /„Durchschlag“ an deinen Armbrüsten oder Türme mit schweren Treffern – du hattest \d+ Gold übrig\./);
  assert.deepEqual(endTips(m, r), [], 'no second counter line under the box');
});

test('after „Durchschlag“ on every crossbow the armour is no cause any more', () => {
  const s = bareTowers();
  for (const b of s.buildings.filter((x) => x.type === 'crossbow')) {
    for (let k = 0; k < 2; k++) applyAction(s, { type: 'upgradeTower', id: b.id, path: 0 });
  }
  assert.equal(forecastRun(s).armor, null);
});

test('English: the armour texts exist', () => {
  for (const k of ['{good} prallen ab', 'Die Panzerung schluckte {p} % des Schadens deiner {towers}.',
    'Baue „{up}“ an deinen {towers} oder Türme mit schweren Treffern.', 'Baue Türme mit schweren Treffern.', 'Treffer']) {
    assert.ok(EN.text[k], k);
  }
});
