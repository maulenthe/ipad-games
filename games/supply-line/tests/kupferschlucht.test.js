// SL-032 map 3 "Kupferschlucht": the new idea is chain D (copper + coal -> coils -> Tesla coil).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { step } from '../src/sim/state.js';
import { isAvailable, checkPlacement } from '../src/sim/buildings.js';
import { learnBlock } from '../src/sim/learn.js';
import { techAllowed } from '../src/sim/tech.js';
import { challengeOf, challengeText, wouldBreak } from '../src/sim/challenge.js';
import { getMap } from '../src/sim/map.js';
import { DT, playBot } from './helpers.js';
import { PASSIVE_K, CROSSBOWS_K, TESLA_K } from './bots-kupfer.js';

const K3 = 'kupferschlucht';
const camp = () => createState(1, K3, 'normal', 'campaign');
const towersOf = (s) => s.buildings.filter((b) => CONFIG.buildings[b.type].tower).length;

test('Kupferschlucht is map 3 of the campaign and brings chains B to D along', () => {
  assert.equal(CONFIG.campaign.order[2], K3);
  const s = camp();
  for (const t of ['chainB', 'chainC', 'chainD']) assert.ok(s.tech[t], `${t} brought along`);
  assert.equal(techAllowed(s, 'chainD'), false, 'not offered again in the research tree');
  assert.ok(isAvailable(s, 'mortar') && isAvailable(s, 'tesla'));
  assert.deepEqual(createState(1, K3).tech, {}, 'classic matches research everything themselves');
});

test('Kupferschlucht: chain D opens after wave 1 with a card; copper and coal lie on opposite sides', () => {
  const s = camp();
  for (const t of ['coppermine', 'winder', 'tesla']) assert.ok(learnBlock(s, t), `${t} waits`);
  assert.match(checkPlacement(s, 'tesla', 21, 7).reason, /Welle 1/);
  const stage = CONFIG.maps[K3].campaign.learn[0];
  assert.ok(stage.title && stage.text && stage.tip && stage.icon);
  applyAction(s, { type: 'startWave' });
  while (s.phase === 'wave') step(s, DT);
  step(s, DT);
  assert.equal(learnBlock(s, 'tesla'), null, 'open after wave 1');
  const m = getMap(K3);
  const hq = m.hq.col + 1;
  const res = CONFIG.maps[K3].resources;
  assert.ok(res.copper.every(([c, , w]) => c + w <= hq - 4), 'copper west, outside the HQ network');
  assert.ok(res.coal.every(([c]) => c >= hq + 5), 'coal east, outside the HQ network');
});

test('Kupferschlucht challenge: at most 4 crossbows (Balance 2026-12-01)', () => {
  const s = camp();
  assert.equal(challengeText(challengeOf(s)), 'Höchstens 4 Armbrüste');
  s.gold = 1e5;
  let n = 0;
  for (let c = 18; c <= 25 && n < 4; c++) for (const r of [6, 7, 8]) if (n < 4 && applyAction(s, { type: 'build', building: 'crossbow', col: c, row: r }).ok) n++;
  assert.equal(n, 4);
  assert.equal(s.challenge.broken, false);
  assert.equal(wouldBreak(s, { type: 'build', building: 'crossbow' }), true);
  assert.equal(wouldBreak(s, { type: 'build', building: 'tesla' }), false, 'Tesla coils do not count');
  assert.equal(wouldBreak(s, { type: 'build', building: 'depot' }), false);
});

// Balance 2026-12-01: a real trade-off – the main bot builds 5 crossbows and breaks the challenge;
// without the crossbow at (21,6) it keeps it and still wins.
const drop = (list, keys) => list.filter((o) => !keys.some((k) => o[0] === k[0] && o[1] === k[1] && o[2] === k[2]));
const LEAN_K = drop(TESLA_K, [['crossbow', 21, 6]]);

test('Kupferschlucht balance: passive and crossbows alone lose, chain D wins in 20–30 minutes', () => {
  const passive = playBot(PASSIVE_K, { mapId: K3, rules: 'campaign' });
  assert.equal(passive.phase, 'lost');
  assert.ok(passive.wave <= 4, `passive fell at wave ${passive.wave}`);
  const bows = playBot(CROSSBOWS_K, { mapId: K3, rules: 'campaign', spend: true });
  assert.equal(bows.phase, 'lost', 'crossbows alone do not hold the Kupferschlucht');
  const tesla = playBot(TESLA_K, { mapId: K3, rules: 'campaign', spend: true });
  assert.equal(tesla.phase, 'won');
  const min = tesla.time / 60;
  assert.ok(min >= 20 && min <= 30, `${min.toFixed(1)} min`);
  assert.equal(tesla.challenge.broken, true, 'the main bot breaks the challenge');
  assert.ok(tesla.stats && tesla.buildings.some((b) => b.type === 'tesla'));
  const easy = playBot(TESLA_K, { mapId: K3, rules: 'campaign', spend: true, difficulty: 'easy' });
  assert.equal(easy.phase, 'won', 'Leicht holds too');
});

test('Kupferschlucht: the challenge star is reachable with 4 crossbows and costs lives', () => {
  const lean = playBot(LEAN_K, { mapId: K3, rules: 'campaign', spend: true });
  assert.equal(lean.phase, 'won');
  assert.equal(lean.challenge.broken, false);
  assert.equal(lean.buildings.filter((b) => b.type === 'crossbow').length, 4);
  const wide = playBot(TESLA_K, { mapId: K3, rules: 'campaign', spend: true });
  assert.ok(wide.lives > lean.lives, `the challenge costs lives: ${wide.lives} > ${lean.lives}`);
});

test('Kupferschlucht tips: no tip for chains B and C brought along, the chain D tip waits for its stage', async () => {
  const { tipCandidates } = await import('../src/hints.js');
  const s = camp();
  const ids = () => tipCandidates(s).map((t) => t.id).join();
  assert.doesNotMatch(ids(), /chain[BCD]/, ids());
  s.learned.coils = true;
  s.wave = 1;
  assert.match(ids(), /chainD/);
  assert.doesNotMatch(ids(), /chain[BC]/);
});

test('Kupferschlucht is longer (Kurs 2, 14.12.): 17 waves, a flyer swarm and a shield wall before the boss', async () => {
  const { waveCount, waveGroups } = await import('../src/sim/waves.js');
  const ctx = { rules: 'campaign', mapId: 'kupferschlucht' };
  assert.equal(waveCount(ctx), 17);
  const count = (num, type) => waveGroups(num, ctx).reduce((n, g) => n + (g.type === type ? g.count : 0), 0);
  assert.ok(count(15, 'flyer') >= 14, 'W15 flyer swarm');
  assert.ok(count(16, 'shield') >= 12, 'W16 shield wall');
  assert.ok(waveGroups(17, ctx).some((g) => CONFIG.enemies[g.type].boss), 'the boss comes last');
});
