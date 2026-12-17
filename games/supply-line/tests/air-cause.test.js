// QA-SOFORT 15.12. (Gletscher W20): flyers cost most lives – preview and defeat window name the same cause and one recipe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playBot, DT } from './helpers.js';
import { STAY_G } from './bots-glacier.js';
import { chainPlan } from '../src/sim/chainplan.js';
import { applyAction } from '../src/sim/actions.js';
import { createState, step, isOver } from '../src/sim/state.js';
import { forecastRun } from '../src/sim/forecast.js';
import { airCause, breachReport } from '../src/sim/breach.js';
import { summarize, endTips, ensureStats, recordLeak, mergeIdle } from '../src/sim/stats.js';
import { createSupplyPreview } from '../src/supplypreview.js';
import { previewVerdict } from '../src/wavebar.js';
import { EN } from '../src/lang/en.js';

test('air rule: air enemies with at least half the lost lives are the cause', () => {
  const s = createState(1, 'gletscher', 'normal', 'campaign');
  ensureStats(s);
  recordLeak(s, 'flyer', 3);
  recordLeak(s, 'airship', 2);
  recordLeak(s, 'runner', 4);
  assert.deepEqual(airCause(null, s, 9), { type: 'flyer', lives: 5, of: 9, arrive: null }, 'flyers and airships together (no arrival HP recorded)');
  assert.equal(airCause(null, s, 11), null, '5 of 11 is not the cause');
  const before = JSON.parse(JSON.stringify(s));
  recordLeak(s, 'flyer', 1);
  assert.equal(airCause(before, s, 3), null, 'since `before`: 1 of 3 lives');
  assert.equal(airCause(null, s, 0), null);
});

test('Gletscher STAY_G W17, chain to the north vein, then no build: preview and defeat window both say „Flieger · baue Flak“', () => {
  let s = null;
  playBot(STAY_G, { mapId: 'gletscher', rules: 'campaign', spend: true, untilWave: 18, onWave: (st) => { if (st.wave === 17) s = JSON.parse(JSON.stringify(st)); } });
  for (const st of chainPlan(s, 'mortar').steps) assert.ok(applyAction(s, { type: 'build', building: st.type, col: st.col, row: st.row }).ok);
  let pre = null;
  while (!isOver(s)) { step(s, DT); if (!pre && s.phase === 'build' && s.wave === 19) pre = JSON.parse(JSON.stringify(s)); }
  assert.ok(pre, 'the match reaches the build phase before W20');
  // preview before W20
  const f = forecastRun(pre);
  assert.equal(f.air?.type, 'flyer', `forecast: −${f.lives} ♥, ${JSON.stringify(f.air)}`);
  const sp = createSupplyPreview({ fc: { shown: f }, cover: { shown: null }, advise: () => true, crossbowFix: () => null,
    duelAdvice: () => ({ text: 'Baue 6 Armbrüste' }), slowStep: () => null, goldPreview: () => null, checkedNow: () => undefined });
  const out = sp(pre);
  // QA-SOFORT 15.12. (v0.358.5): here the flak works gets no iron – the line names the works (tests/airstarve.test.js)
  assert.equal(out.cause, 'Flieger brechen durch · Flakwerk braucht Eisen');
  assert.equal(out.hint, null, 'no crossbow advice beside it');
  assert.equal(out.need, null, 'no ammo bar beside it (QA 15.12.: „Bolzen/min 300 von 1.108“ was a second recipe)');
  assert.equal(previewVerdict(null, out).text, `✗ Flieger brechen durch · ${f.fatal ? 'Niederlage' : `−${f.lives} ♥`}`); // POLISH QA 17.12.: the words of the head
  // QA-Spaß 16.12.: beside „Mine ›“ / „Flak ›“ no second advice „Dein Gold kann die Welle halten“
  const gold = { id: null, text: 'Dein Gold kann die Welle halten', note: 'Baue aus oder baue neu' };
  const withGold = createSupplyPreview({ fc: { shown: f }, cover: { shown: null }, advise: () => false, crossbowFix: () => null,
    duelAdvice: () => null, slowStep: () => null, goldPreview: () => gold, checkedNow: () => undefined })(pre);
  assert.ok(withGold.pole, 'the button leads to a tile');
  assert.equal(withGold.gold, null, 'the button is the one advice');
  // defeat window
  assert.equal(s.phase, 'lost');
  const r = breachReport(s);
  assert.equal(r.reason, 'air', r.title);
  assert.equal(r.title, 'Durchbruch: Flieger · baue Flak');
  assert.match(r.text, /^Flieger kosteten \d+ von 20 verlorenen ♥\. .*Baue Flak, denn ihre Granaten treffen alle Flieger im Umkreis\.$/);
  assert.doesNotMatch(mergeIdle(r, { gold: 772, towers: 6 }).text, /Armbr/, 'the idle gold buys no crossbows here');
  assert.deepEqual(endTips(summarize(s), r), [], 'the leak tip would repeat the flyers');
  for (const k of ['{enemies} brechen durch', '{enemies} kosteten {n} von {of} verlorenen ♥.', 'Durchbruch: {enemies} · {fix}']) assert.ok(EN.text[k], k);
});
