// QA 2026-11-30: the dry-tower warning names the real bottleneck; the challenge waits for the tutorial end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { warning, deliveryStuck } from '../src/hints.js';

function dryCrossbow() {
  const s = createState(11);
  applyAction(s, { type: 'build', building: 'crossbow', col: 9, row: 5 });
  s.phase = 'wave';
  const b = s.buildings.find((x) => x.type === 'crossbow');
  b.status = 'noAmmo';
  s.waveTime = b.dry = CONFIG.dryWarning.minDry; // dry long enough to warn (QA 2026-12-01)
  return s;
}

test('dry warning: empty HQ and no full maker -> build more makers', () => {
  const s = dryCrossbow();
  // QA 2026-12-01: the whole chain stands, so the advice asks for more makers (not for a missing link).
  applyAction(s, { type: 'build', building: 'sawmill', col: 11, row: 7 });
  applyAction(s, { type: 'build', building: 'boltshop', col: 10, row: 9 });
  s.netRev = (s.netRev ?? 0) + 1;
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0;
  assert.equal(deliveryStuck(s, 'crossbow'), false);
  const w = warning(s);
  assert.equal(w.id, 'dry:crossbow');
  assert.match(w.text, /Eine Armbrust hat keine Bolzen\. Baue mehr Sägewerke und Bolzenwerkstätten\./);
});

// SL-041: the chain stands (a missing link would come first), the bolts wait – the way is the bottleneck.
const withChain = (s) => {
  applyAction(s, { type: 'build', building: 'sawmill', col: 11, row: 7 });
  applyAction(s, { type: 'build', building: 'boltshop', col: 10, row: 9 });
  s.netRev = (s.netRev ?? 0) + 1;
  return s;
};

test('dry warning: bolts wait in the HQ -> the network is too slow', () => {
  const s = withChain(dryCrossbow());
  s.buildings.find((b) => b.type === 'hq').store.bolts = CONFIG.dryWarning.hqStock;
  const w = warning(s);
  assert.equal(w.id, 'dry:crossbow:net');
  assert.match(w.text, /^⚠ Eine Armbrust hat keine Bolzen\. Der Vorrat ist da, aber das Netz liefert zu langsam\./);
  assert.doesNotMatch(w.text, /Sägewerk|Bolzenwerkstätten/);
});

test('dry warning: a bolt workshop with a full store -> the network is too slow', () => {
  const s = withChain(dryCrossbow());
  s.buildings.find((b) => b.type === 'hq').store.bolts = 0;
  s.buildings.push({ id: 999, type: 'boltshop', col: 0, row: 0, status: 'outputFull', output: { bolts: 12 } });
  assert.equal(deliveryStuck(s, 'crossbow'), true);
  assert.equal(warning(s).id, 'dry:crossbow:net');
  // A full foundry says nothing about bolts.
  s.buildings.pop();
  s.buildings.push({ id: 998, type: 'foundry', col: 0, row: 0, status: 'outputFull', output: {} });
  assert.equal(warning(s).id, 'dry:crossbow');
});

test('challenge intro after the tutorial: kept and broken text, none in classic', async () => {
  const { challengeIntro } = await import('../src/sim/challenge.js');
  const s = createState(3, CONFIG.tutorialMap, CONFIG.difficulty.default, 'campaign');
  const text = challengeIntro(s);
  assert.match(text, /^★ Herausforderung dieser Karte: Höchstens \d+ /);
  assert.match(text, /dritten Stern/);
  s.challenge = { ...(s.challenge ?? {}), broken: true };
  assert.match(challengeIntro(s), /Diesmal ist sie verfehlt/);
  const classic = createState(3, CONFIG.tutorialMap, CONFIG.difficulty.default, 'classic');
  assert.equal(challengeIntro(classic), null);
});
