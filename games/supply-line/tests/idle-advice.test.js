// QA 2026-12-03 (Rostfluss W12, Normal): the defeat advice named „33 Armbrüste“ and kept quiet about 458 unused FP.
// Now: at most CONFIG.stats.idleMaxTowers crossbows (the rest goes into upgrades), and unused FP come first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idleGold, idleStep, mergeIdle, idleResearch, idleResearchText, summarize } from '../src/sim/stats.js';
import { createState } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';

const power = { reason: 'power', cause: 'Die Gegner hielten zu viel aus.', act: 'Baue Türme aus oder baue mehr Türme.', fixed: false, text: 'x' };
const MAX = CONFIG.stats.idleMaxTowers;

test('much free gold names at most idleMaxTowers crossbows and the upgrades', () => {
  const idle = idleGold(1678, 10, 20);
  assert.equal(idle.towers, MAX);
  assert.equal(idle.capped, true);
  assert.equal(idle.limited, false);
  const text = mergeIdle(power, idle).text;
  assert.equal(text, `${power.cause} Baue ${MAX} Armbrüste direkt am Pfad und baue Türme aus – du hattest 1.678 Gold übrig.`); // QA 06.12.: thousands mark
  for (const n of text.match(/\d+(?= Armbr)/g)) assert.ok(Number(n) <= MAX, n);
});

test('a little free gold stays as before', () => {
  const idle = idleGold(227, 10, 20);
  assert.equal(idle.towers, 4);
  assert.equal(idle.capped, undefined);
  assert.equal(idleStep(power, idle), 'Baue 4 Armbrüste direkt am Pfad oder baue Türme aus');
});

test('a challenge limit below the cap stays the limit', () => {
  const idle = idleGold(1678, 10, 20, 2);
  assert.deepEqual([idle.towers, idle.limited, !!idle.capped], [2, true, false]);
  const wide = idleGold(1678, 10, 20, 40);
  assert.deepEqual([wide.towers, wide.limited, wide.capped], [MAX, false, true]);
});

test('unused FP for a node: the defeat advice names the research first', () => {
  const s = createState(1, 'kohlental', 'normal', 'classic');
  s.fp = 458;
  s.gold = 1678;
  s.lives = 0;
  s.phase = 'lost';
  const r = idleResearch(s);
  assert.ok(r, 'a node is researchable');
  assert.equal(r.fp, 458);
  assert.equal(idleResearchText(r), `458 FP lagen ungenutzt: Öffne „Forschung“ und erforsche z. B. „${r.node}“.`);
  const m = summarize(s);
  assert.deepEqual(m.idleFp, r);
  assert.equal(m.idle.towers, MAX);
});

test('no research advice without enough FP or after a victory', () => {
  const s = createState(1, 'kohlental', 'normal', 'classic');
  s.fp = 10;
  assert.equal(idleResearch(s), null);
  s.fp = 999;
  s.phase = 'won';
  assert.equal(summarize(s).idleFp, null);
});
