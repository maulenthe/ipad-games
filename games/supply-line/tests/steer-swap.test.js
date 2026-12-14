// Probe „★ als Tausch“ (QA-Spaß 14.12., Frostsee W18, 6/10): „Der ★ ist alles oder nichts – ein Münzwurf.“
// (1) The ★ is softer: the ★ works takes 2 of 3 shared goods (map flag prioYield), the other works gets the rest.
// (2) The wave preview plays both ways on copies and shows them side by side: „★ Gießerei 17 ♥ · ★ Flakwerk ✗ Niederlage“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/state.js';
import { swapTrialRun } from '../src/sim/steertrial.js';
import { createSteerView } from '../src/steerview.js';
import { playBot } from './helpers.js';
import { FLAK_F, FLAK_F_NOSTEER } from './bots-frost.js';
import { CROSSBOWS_K } from './bots-kupfer.js';

const OPTS = { mapId: 'frostsee', rules: 'campaign', spend: true };

/** Shrapnel and grenades made in the next wave with ★ at `want` (or none). */
function madeWith(s0, want) {
  const s = JSON.parse(JSON.stringify(s0));
  for (const b of s.buildings) if (b.type === 'flakworks' || b.type === 'foundry') applyAction(s, { type: 'setPriority', id: b.id, high: b.type === want });
  const m0 = { ...s.stats.made };
  applyAction(s, { type: 'startWave' });
  while (s.phase === 'wave') step(s, 1 / CONFIG.sim.tickRate);
  return { flak: (s.stats.made.flak ?? 0) - (m0.flak ?? 0), lives: s.lives };
}

test('the softer ★: with ★ at the foundry the flak works still gets iron, with ★ at the flak works it gets more', () => {
  assert.equal(CONFIG.maps.frostsee.prioYield, 3);
  let snap = null;
  playBot(FLAK_F_NOSTEER, { ...OPTS, untilWave: 8, each: (s) => {
    if (!snap && s.wave === 7 && s.phase === 'build' && s.countdown < 2) snap = JSON.parse(JSON.stringify(s));
  } });
  const ground = madeWith(snap, 'foundry');
  const air = madeWith(snap, 'flakworks');
  assert.ok(ground.flak > 0, 'the flak works gets about 1 of 3 iron');
  assert.ok(air.flak > ground.flak, `★ flak works ${air.flak} shrapnel, ★ foundry ${ground.flak}`);
  assert.ok(air.lives > ground.lives, 'air wave 8: ★ at the flak works saves lives');
});

test('a new ★ starts its count; maps without prioYield keep the hard ★', () => {
  const s = playBot(FLAK_F, { ...OPTS, untilWave: 9 });
  const works = s.buildings.find((b) => b.type === 'flakworks');
  works.prioRun = 5;
  applyAction(s, { type: 'setPriority', id: works.id, high: true });
  assert.equal(works.prioRun, undefined);
  for (const id in CONFIG.maps) if (id !== 'frostsee') assert.equal(CONFIG.maps[id].prioYield, undefined, id);
});

test('Frostsee after W17: the swap trial shows both ways – ★ foundry holds, ★ flak works loses', () => {
  const s = playBot(FLAK_F, { ...OPTS, grow: false, untilWave: 17 });
  const r = swapTrialRun(s);
  assert.equal(r.until, 19);
  const [ground, air] = r.ways;
  assert.equal(ground.type, 'foundry');
  assert.equal(air.type, 'flakworks');
  assert.ok(!ground.lost && ground.lives >= 12, `★ foundry ${ground.lives} ♥`);
  assert.ok(air.lost, '★ flak works: 42 runners and 7 beetles break through in W18');
  assert.deepEqual(ground.rivals, [air.id]);
  // The preview line (steerview.js): both ways, the better one marked, one tap per way.
  const view = createSteerView({ state: () => s, fc: { key: 'w17' } });
  for (let i = 0; i < 50 && !view.steerPreview(s); i++) view.updateSteerTrial(1e4);
  const p = view.steerPreview(s);
  assert.equal(p.text, '★ bis Welle 19: Welches Werk zuerst?');
  assert.deepEqual(p.ways.map((w) => [w.name, w.result, w.best, w.lost]),
    [['Gießerei', `${ground.lives} ♥`, true, false], ['Flakwerk', '✗ Niederlage', false, true]]);
  assert.equal(view.steerGainText(view.shownTrial(ground.id)), `bis Welle 19: ${ground.lives} ♥`);
  const panel = view.steerModel({ prio: true, goods: ['iron'], taker: null });
  assert.match(panel.note, /^Bekommt 2 von 3 Lieferungen/);
});

test('equal ways: no question; other maps have no swap', () => {
  const s = playBot(FLAK_F, { ...OPTS, grow: false, untilWave: 13 });
  const r = swapTrialRun(s);
  assert.equal(r.ways[0].lives, r.ways[1].lives, 'W14–W15: the ★ changes nothing');
  const view = createSteerView({ state: () => s, fc: { key: 'w13' } });
  for (let i = 0; i < 50; i++) view.updateSteerTrial(1e4);
  assert.equal(view.steerPreview(s), null);
  const k = playBot(CROSSBOWS_K, { mapId: 'kupferschlucht', rules: 'campaign', spend: true, untilWave: 5 });
  assert.equal(swapTrialRun(k), null);
});
