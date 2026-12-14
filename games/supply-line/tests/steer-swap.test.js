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

test('Frostsee after W17: the swap trial shows both ways – ★ foundry holds better; after W21 ★ flak works', () => {
  // QA 14.12.: the copies play the whole build phase (30 s) like the match – the ★ flak works way now holds with 7 ♥.
  const s = playBot(FLAK_F, { ...OPTS, grow: false, untilWave: 17 });
  const r = swapTrialRun(s);
  assert.equal(r.until, 19);
  const [ground, air] = r.ways;
  assert.equal(ground.type, 'foundry');
  assert.equal(air.type, 'flakworks');
  assert.ok(!ground.lost && ground.lives >= 12, `★ foundry ${ground.lives} ♥`);
  assert.ok(air.lives < ground.lives, `★ flak works ${air.lives} ♥ < ★ foundry ${ground.lives} ♥ (runners and beetles in W18)`);
  assert.deepEqual(ground.rivals, [air.id]);
  // The preview line (steerview.js): both ways, the better one marked, one tap per way.
  const view = createSteerView({ state: () => s, fc: { key: 'w17' } });
  for (let i = 0; i < 50 && !view.steerPreview(s); i++) view.updateSteerTrial(1e4);
  const p = view.steerPreview(s);
  assert.equal(p.text, '★ an welches Werk? ♥ nach Welle 19:'); // QA-Spaß 14.12.: the ♥ say which wave they mean
  assert.deepEqual(p.ways.map((w) => [w.name, w.result, w.best, w.lost]),
    [['Gießerei', `${ground.lives} ♥`, true, false], ['Flakwerk', `${air.lives} ♥`, false, false]]);
  assert.equal(view.steerGainText(view.shownTrial(ground.id)), `bis Welle 19: ${ground.lives} ♥`);
  const panel = view.steerModel({ prio: true, goods: ['iron'], taker: null });
  assert.match(panel.note, /^Bekommt 2 von 3 Lieferungen/);
  // The answer changes later: after W21 (W22 with the large air swarm) only ★ flak works holds.
  const [g21, a21] = swapTrialRun(playBot(FLAK_F, { ...OPTS, grow: false, untilWave: 21 })).ways;
  assert.ok(g21.lost && !a21.lost, `W21: ★ foundry ${g21.lost ? 'lost' : g21.lives}, ★ flak works ${a21.lives} ♥`);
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

test('QA 14.12. (Frostsee W17): the ♥ of a way do not jump – not with the second of the build phase, not with a tap', () => {
  const s = playBot(FLAK_F, { ...OPTS, grow: false, untilWave: 17 });
  const at0 = swapTrialRun(s);
  const later = JSON.parse(JSON.stringify(s));
  for (let i = 0; i < 6 * CONFIG.sim.tickRate; i++) step(later, 1 / CONFIG.sim.tickRate);
  assert.equal(later.phase, 'build');
  const lives = (r) => r.ways.map((w) => w.lives);
  assert.deepEqual(lives(swapTrialRun(later)), lives(at0), 'trial after 6 s of the build phase = trial at 0 s');
  // A tap on a way sets ★ (forecast key changes by „*“ only): the shown result stays.
  const fc = { key: 'w17|a' };
  const view = createSteerView({ state: () => s, fc });
  for (let i = 0; i < 50 && !view.steerPreview(s); i++) view.updateSteerTrial(1e4);
  const before = view.steerPreview(s).ways.map((w) => w.result);
  const foundry = s.buildings.find((b) => b.type === 'foundry');
  applyAction(s, { type: 'setPriority', id: foundry.id, high: true });
  fc.key = 'w17|a*';
  view.updateSteerTrial(1e4);
  const p = view.steerPreview(s);
  assert.deepEqual(p.ways.map((w) => w.result), before);
  assert.ok(p.ways.find((w) => w.name === 'Gießerei').now, 'the frame moves to the foundry');
});

// QA-SOFORT 14.12. (Frostsee W21: „★-Zeile 7 ♥, Prognose Niederlage – zwei Antworten auf dieselbe Frage“): on the swap
// map the forecast waits out the build phase like the ★ line; the call-now copy is the call button's „jetzt“.
test('Frostsee: the forecast waits out the build phase like the ★ line, the call-now copy prices calling early', async () => {
  const { forecastRun, forecastStart, forecastStep, forecastResult, waitsOut } = await import('../src/sim/forecast.js');
  const s = playBot(FLAK_F, { ...OPTS, grow: false, untilWave: 21 });
  assert.equal(s.phase, 'build');
  assert.equal(waitsOut(s), true);
  const wait = forecastRun(s);
  const job = forecastStart(s, { realOnly: true, now: true });
  while (!forecastStep(job, 1000));
  const now = forecastResult(s, job);
  // the match when you wait: W22 costs nothing; called now it is lost
  const real = JSON.parse(JSON.stringify(s));
  while (real.wave < 22 || real.phase === 'wave') step(real, 1 / CONFIG.sim.tickRate);
  assert.equal(wait.lives, s.lives - real.lives, 'forecast = the match after the whole build phase');
  assert.equal(wait.fatal, false);
  assert.equal(now.fatal, true, 'calling now loses – the call button says „jetzt ✗ Niederlage“');
  const way = swapTrialRun(s).ways.find((w) => s.buildings.find((b) => b.id === w.id)?.prio);
  assert.ok(way.lives > 0 && !wait.fatal, 'the ★ line and the forecast agree for the ★ as it stands');
  assert.equal(waitsOut({ mapId: 'kohlental' }), false, 'every other map still calls now');
});

// QA-Spaß 14.12. (6/10): „Der Wechsel kommt einmal (W21). Ohne Hinweis merke ich ihn nur, wenn ich die Vorschau jede
// Welle lese.“ – when the ★ stands on the weaker way, one line names the way that holds better now.
test('Frostsee: the ★ on the weaker way gets a line „Neu: ★ … hält jetzt besser.“; on the better way none', () => {
  const preview = (wave, type) => {
    const s = playBot(FLAK_F, { ...OPTS, grow: false, untilWave: wave });
    for (const b of s.buildings) if (b.type === 'foundry' || b.type === 'flakworks') b.prio = b.type === type;
    const view = createSteerView({ state: () => s, fc: { key: `w${wave}` } });
    for (let i = 0; i < 50 && !view.steerPreview(s); i++) view.updateSteerTrial(1e4);
    return view.steerPreview(s);
  };
  assert.equal(preview(17, 'foundry').flip, null, 'W17: ★ foundry is the better way');
  assert.equal(preview(17, 'flakworks').flip, 'Neu: ★ Gießerei hält jetzt besser.');
  const w21 = preview(21, 'foundry');
  assert.equal(w21.flip, 'Neu: ★ Flakwerk hält jetzt besser.', 'after W21 the answer changes');
  assert.ok(w21.ways.find((w) => w.name === 'Gießerei').now);
  assert.equal(preview(21, 'flakworks').flip, null);
});
