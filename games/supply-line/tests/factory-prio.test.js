// Probe Werk-Vorrang (SL-Lead 06.12., Frostsee): Frost slows the smelter, iron is short for mortars and flak at once.
// A factory with Vorrang (★) takes its goods before the other factories (sim/steer.js, logistics.js rank).
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { recipeTime } from '../src/sim/tech.js';
import { dispatch } from '../src/sim/logistics.js';
import { steerOf, sharedGoods } from '../src/sim/steer.js';
import { prioAllowed } from '../src/sim/buildings.js';
import { playBot } from './helpers.js';
import { FLAK_F, FLAK_F_NOSTEER, FLAK2_F, CROSS_F, PASSIVE_F } from './bots-frost.js';

const OPTS = { mapId: 'frostsee', rules: 'campaign', spend: true, grow: true }; // 09.12.: the late waves need the gold spent
const of = (s, type) => s.buildings.find((b) => b.type === type);

test('Frost: the smelter takes 2.5× as long on Frostsee only; Vorrang for factories only where the map allows it', () => {
  const frost = createState(1, 'frostsee', 'normal', 'campaign');
  const coal = createState(1, 'kohlental', 'normal', 'campaign');
  const smelter = { type: 'smelter' };
  assert.equal(recipeTime(frost, smelter), CONFIG.buildings.smelter.recipe.time * 2.5);
  assert.equal(recipeTime(coal, smelter), CONFIG.buildings.smelter.recipe.time);
  assert.equal(recipeTime(frost, { type: 'foundry' }), CONFIG.buildings.foundry.recipe.time, 'only the smelter');
  const s = playBot(FLAK_F_NOSTEER, { ...OPTS, untilWave: 7 });
  const works = of(s, 'flakworks');
  assert.ok(works && of(s, 'foundry'), 'both iron works stand by wave 7');
  assert.ok(applyAction(s, { type: 'setPriority', id: works.id, high: true }).ok);
  assert.equal(applyAction(s, { type: 'setPriority', id: of(s, 'sawmill').id, high: true }).ok, false, 'an extractor has no Vorrang');
  assert.ok(applyAction(s, { type: 'setPriority', id: of(s, 'crossbow').id, high: true }).ok, 'towers keep theirs');
  assert.equal(prioAllowed({ mapId: 'kohlental' }, works), false, 'no Vorrang for factories off Frostsee');
  assert.equal(prioAllowed({ mapId: 'kohlental' }, of(s, 'crossbow')), true);
});

test('steerOf: the works built first takes the iron first – until the other one gets ★', () => {
  const s = playBot(FLAK_F_NOSTEER, { ...OPTS, untilWave: 7 });
  const works = of(s, 'flakworks');
  const foundry = of(s, 'foundry');
  assert.deepEqual(sharedGoods(s, works), ['iron']);
  assert.deepEqual(steerOf(s, works), { prio: false, goods: ['iron'], taker: { type: 'foundry', good: 'iron' } });
  assert.equal(steerOf(s, foundry).taker, null, 'the foundry was built first');
  applyAction(s, { type: 'setPriority', id: works.id, high: true });
  assert.deepEqual(steerOf(s, works), { prio: true, goods: ['iron'], taker: null });
  assert.deepEqual(steerOf(s, foundry).taker, { type: 'flakworks', good: 'iron' });
  assert.equal(steerOf(s, of(s, 'mortar')), null, 'towers use their own ★');
  // POLISH (QA 06.12.): no other works takes the smelter's goods – no ★ toggle without effect; a ★ set earlier stays removable
  const smelter = of(s, 'smelter');
  assert.deepEqual(sharedGoods(s, smelter), []);
  assert.equal(steerOf(s, smelter), null);
  smelter.prio = true;
  assert.deepEqual(steerOf(s, smelter), { prio: true, goods: [], taker: null });
});

test('POLISH ★-Frage: one number for „ohne ★“ (the forecast); the ★ line and its toast name what ★ saves', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const steer = readFileSync(new URL('../src/steerview.js', import.meta.url), 'utf8'); // Code-Atlas Scheibe 31
  assert.doesNotMatch(main + steer, /ohne ★ \{a\} ♥/);
  assert.match(steer, /note: steerGainText\(r\)/);
  assert.match(main, /t\('★ Vorrang: \{name\} zuerst · \{gain\}', \{ name, gain: steer\.steerGainText\(trial\) \}\)/);
});

test('dispatch: one iron goes to the works with Vorrang', () => {
  for (const want of ['foundry', 'flakworks']) {
    const s = playBot(FLAK_F_NOSTEER, { ...OPTS, untilWave: 7 });
    for (const b of s.buildings) {
      if (b.output?.iron) b.output.iron = 0;
      if (b.input?.iron !== undefined) { b.input.iron = 0; b.incoming.iron = 0; b.req.iron = false; }
      if (b.type === 'hq') b.store.iron = 1;
      if (b.tokens !== undefined) b.tokens = 99; // full throughput: this test is about the order, not a busy HQ
    }
    applyAction(s, { type: 'setPriority', id: of(s, want).id, high: true });
    s.tick = 0;
    dispatch(s);
    const other = want === 'foundry' ? 'flakworks' : 'foundry';
    assert.equal(of(s, want).incoming.iron, 1, `${want} gets the iron`);
    assert.equal(of(s, other).incoming.iron, 0, `${other} waits`);
  }
});

test('bots: steering the iron by the wave preview wins clearly; no Vorrang loses, always flak or a 2nd smelter cost ♥', (t) => {
  const steer = playBot(FLAK_F, OPTS);
  assert.equal(steer.phase, 'won');
  assert.ok(steer.lives >= 14, `steer ${steer.lives} ♥`);
  const none = playBot(FLAK_F_NOSTEER, OPTS);
  assert.equal(none.phase, 'lost', 'foundry first starves the flak in the big air waves');
  const always = playBot(FLAK_F_NOSTEER, { ...OPTS, each: (s) => { for (const b of s.buildings) if (b.type === 'flakworks' && !b.prio) applyAction(s, { type: 'setPriority', id: b.id, high: true }); } });
  // Ernte 08.12. („Keine Welle ohne Wahl“): W12 brings air and armour, W13 a swarm mass – always ★ flak starves the
  // mortars; it loses or ends far behind.
  assert.ok(always.phase === 'lost' || steer.lives - always.lives >= 4, `steer ${steer.lives} ♥ vs always flak ${always.lives} ♥ – timing matters`);
  // v0.256 (ring round the lake): a second smelter instead of ★ costs the gold the ring needs – it loses or ends far behind.
  const two = playBot(FLAK2_F, OPTS);
  assert.ok(two.phase === 'lost' || steer.lives - two.lives >= 6, `steer ${steer.lives} ♥ vs 2nd smelter ${two.phase} ${two.lives} ♥`);
  // v0.237 (25 waves): without flak the late waves end the match (frostsee.test.js)
  assert.equal(playBot(PASSIVE_F, OPTS).phase, 'lost');
  const easy = playBot(FLAK_F_NOSTEER, { ...OPTS, difficulty: 'easy' });
  assert.equal(easy.phase, 'won', 'on Leicht a player who never finds ★ still wins');
  t.diagnostic(`★ ${steer.lives} ♥ · ohne ★ ${none.phase} W${none.wave} · immer Flak ${always.phase} ${always.lives} ♥ · 2. Schmelze ${two.phase} ${two.lives} ♥ · Leicht ohne ★ ${easy.lives} ♥`);
});

test('learn: the frost card opens with the first flak works (DE and EN text)', () => {
  const stage = CONFIG.maps.frostsee.campaign.learn.find((st) => st.id === 'frost');
  assert.deepEqual(stage.when, { built: 'flakworks' });
  assert.match(stage.text, /2,5-mal/);
  assert.match(stage.tip, /Vorrang/);
  const s = playBot(FLAK_F_NOSTEER, { ...OPTS, untilWave: 7 });
  assert.ok(s.learned?.frost, 'open once the flak works stands');
});

test('defeat (QA 06.12., Frostsee W10): empty flak without ★ names the flak works and the Vorrang, no „Baue Flak“', async () => {
  const { breachReport } = await import('../src/sim/breach.js');
  const { summarize, endTips } = await import('../src/sim/stats.js');
  // v0.256 (ring round the lake): without ★ the match falls in W8–W10 (flak empty in W8, the ground after it); lives are
  // kept through wave 8 so it runs until the late air waves starve the flak.
  // 09.12.: this checks the report, not the balance – it runs on the old late ramp (1.0, no grow), where the flak is
  // the first tower to run dry; at 2.5 the bot that never spends its gold runs out of bolts first.
  // v0.288 (Weiche on Frostsee): the scene keeps the plain depot stages – Umschlag (throughput 10) feeds the flak works.
  const ramp = CONFIG.maps.frostsee.campaign.hpRamp;
  const hp = ramp[2];
  const ways = CONFIG.depotBranches;
  ramp[2] = 1;
  CONFIG.depotBranches = [];
  let s;
  try { s = playBot(FLAK_F_NOSTEER, { ...OPTS, grow: false, each: (x) => { if (x.wave < 9) x.lives = 20; } }); } finally { ramp[2] = hp; CONFIG.depotBranches = ways; }
  assert.equal(s.phase, 'lost');
  const r = breachReport(s);
  assert.equal(r.reason, 'ammo', r.text);
  assert.equal(r.icon, 'flakworks');
  assert.equal(r.title, 'Durchbruch: Flakwerk ohne Eisen');
  assert.match(r.text, /Flak waren in Welle \d+ leer\. Das Flakwerk bekam zu wenig Eisen, denn die Gießerei ist vorher dran\./);
  assert.match(r.text, /Tippe vor Luft-Wellen das Flakwerk an und gib ihm ★ Vorrang\./);
  assert.doesNotMatch(r.text, /hatten Munition/);
  const flak = s.buildings.filter((b) => b.type === 'flak').map((b) => b.id);
  assert.ok(r.empty.every((id) => flak.includes(id)), 'the map marks the empty flak');
  assert.deepEqual(endTips(summarize(s), r), [], 'no second tip „Baue Flak“');
  // With ★ on the flak works the Vorrang is no longer the reason.
  of(s, 'flakworks').prio = true;
  assert.equal(breachReport(s).steer, undefined);
});

test('steerHint (QA-Spaß 06.12.): the preview asks for ★ when the next wave wants the other works – air → flak works, ground → foundry', async () => {
  const { steerHint } = await import('../src/sim/steer.js');
  const { airWave } = await import('./helpers.js');
  const s = playBot(FLAK_F_NOSTEER, { ...OPTS, untilWave: 7 });
  const works = of(s, 'flakworks');
  const foundry = of(s, 'foundry');
  for (let w = 8; w <= 15; w++) {
    const h = steerHint(s, w);
    if (airWave(s, w)) assert.deepEqual(h, { id: works.id, type: 'flakworks', air: true, rivals: [] }, `wave ${w}`);
    else assert.equal(h, null, `wave ${w}: the foundry is served first anyway`);
  }
  // The tap of the preview: ★ to the flak works. Then a ground wave asks for the foundry and names the rival ★.
  applyAction(s, { type: 'setPriority', id: works.id, high: true });
  assert.equal(steerHint(s, 8), null, 'air wave with ★ flak works: nothing to do');
  assert.deepEqual(steerHint(s, 9), { id: foundry.id, type: 'foundry', air: false, rivals: [works.id] });
  const coal = playBot(FLAK_F_NOSTEER, { ...OPTS, untilWave: 2 });
  coal.mapId = 'eisgang';
  assert.equal(steerHint(coal, 3), null, 'no Vorrang for works off Frostsee');
});
