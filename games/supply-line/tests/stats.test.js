// SL-011: match statistics for the end screen (kills per tower, spending, supply rate, history, tip).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { summarize, bucketOf, recordKill, idleGold, waveReport } from '../src/sim/stats.js';
import { playBot, run, PASSIVE, SOLID_B } from './helpers.js';

test('spending lands in the right bucket (industry / towers / network)', () => {
  assert.equal(bucketOf('sawmill'), 'industry');
  assert.equal(bucketOf('boltshop'), 'industry');
  assert.equal(bucketOf('crossbow'), 'towers');
  assert.equal(bucketOf('signal'), 'towers');
  assert.equal(bucketOf('depot'), 'network');
  assert.equal(bucketOf('lab'), 'network');
  const s = createState(3);
  s.gold = 5000;
  applyAction(s, { type: 'build', building: 'sawmill', col: 11, row: 7 });
  applyAction(s, { type: 'build', building: 'crossbow', col: 9, row: 5 });
  const tower = s.buildings.find((b) => b.type === 'crossbow');
  applyAction(s, { type: 'upgradeTower', id: tower.id, path: 0 });
  assert.ok(applyAction(s, { type: 'build', building: 'depot', col: 10, row: 11 }).ok);
  const sp = s.stats.spent;
  assert.equal(sp.industry, CONFIG.buildings.sawmill.cost);
  assert.equal(sp.towers, CONFIG.buildings.crossbow.cost + CONFIG.buildings.crossbow.paths[0].tiers[0].cost);
  assert.equal(sp.network, CONFIG.buildings.depot.cost);
  const sum = summarize(s);
  assert.equal(sum.spent.reduce((a, b) => a + b.share, 0) >= 99, true);
});

test('a solid match records kills per tower type, best tower, goods, supply rate and one history entry per wave', () => {
  const s = playBot(SOLID_B, { untilWave: 8, seed: 4 });
  assert.equal(s.phase, 'build');
  const st = s.stats;
  const byType = Object.values(st.killsBy).reduce((a, b) => a + b, 0);
  assert.ok(byType > 0 && byType <= st.kills, 'kills credited to towers');
  assert.ok(st.best && st.best.kills > 0, 'best tower known');
  const bestNow = Math.max(...s.buildings.filter((b) => b.kills).map((b) => b.kills));
  assert.ok(st.best.kills >= bestNow, 'best tower has the most kills');
  assert.ok(st.made.bolts > 0 && st.made.wood > 0, 'goods counted');
  assert.ok(st.earned > 0, 'gold earned');
  assert.equal(st.history.length, 8, 'one entry per finished wave');
  assert.deepEqual(st.history.map((h) => h.wave), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.ok(st.towerTime > 0 && st.readyTime <= st.towerTime + 1e-9);
  const sum = summarize(s);
  assert.ok(sum.ready > 50 && sum.ready <= 100, `supply rate ${sum.ready} %`);
  assert.equal(sum.towers[0].share, Math.max(...sum.towers.map((t) => t.share)), 'towers sorted by damage share');
  assert.ok(Math.abs(sum.towers.reduce((a, t) => a + t.share, 0) - 100) <= sum.towers.length, 'damage shares add up to 100 %');
  assert.ok(sum.goods.length >= 2 && sum.goods[0].n >= sum.goods[1].n);
});

test('a passive defeat: history ends with 0 lives and the tip names the real reason', () => {
  const s = playBot(PASSIVE, { untilWave: 12 });
  assert.equal(s.phase, 'lost');
  const sum = summarize(s);
  assert.equal(sum.won, false);
  const last = sum.history[sum.history.length - 1];
  assert.equal(last.wave, s.wave);
  assert.equal(last.lives, 0);
  // Two towers without any bolt factory: they ran dry.
  assert.ok(sum.ready < CONFIG.stats.readyWarn * 100, `supply rate ${sum.ready} %`);
  assert.match(sum.tip, /keine Munition/);
  assert.ok(!sum.tip.includes('{n}'));
});

test('tip texts follow the writing rules (≤ 2 sentences, ≤ 20 words each)', () => {
  for (const [k, text] of Object.entries(CONFIG.stats.tips)) {
    const sentences = text.split(/(?<=[.!])\s+/).filter(Boolean);
    assert.ok(sentences.length <= 2, `${k}: ${sentences.length} sentences`);
    for (const x of sentences) assert.ok(x.split(/\s+/).length <= 20, `${k}: "${x}"`);
  }
});

test('a kill from a demolished source still counts, but for no tower', () => {
  const s = createState(1);
  recordKill(s, null);
  assert.equal(s.stats.kills, 1);
  assert.deepEqual(s.stats.killsBy, {});
  assert.equal(summarize(s).best, null);
});

test('statistics survive save and load', () => {
  const s = playBot(SOLID_B, { untilWave: 3, seed: 2 });
  const back = deserialize(serialize(s));
  assert.deepEqual(back.stats, s.stats);
});

test('migration v9 -> v10: old saves get empty statistics and keep playing', () => {
  const s = createState(5);
  applyAction(s, { type: 'build', building: 'crossbow', col: 9, row: 5 });
  const old = JSON.parse(JSON.stringify(s));
  old.saveVersion = 9;
  old.stats = { kills: 12, leaked: 1, shots: 40, delivered: 30, built: 1, earlyGold: 5 };
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.equal(back.stats.kills, 12);
  assert.deepEqual(back.stats.history, []);
  assert.deepEqual(back.stats.spent, { industry: 0, towers: 0, network: 0 });
  run(back, 5);
  const sum = summarize(back);
  assert.equal(sum.kills, back.stats.kills);
});

test('end screen: research brought along from earlier maps does not count as researched', () => {
  const s = createState(1, 'rostfluss', 'normal', 'campaign');
  assert.equal(Object.keys(s.tech).length, 3);
  assert.equal(summarize(s).researched, 0);
  s.tech.depot2 = true;
  assert.equal(summarize(s).researched, 1);
  assert.equal(summarize(createState(1, 'kohlental')).researched, 0);
});

// QA 2026-11-30: Kohlental, no new towers from wave 2 on – 704 gold left while all 20 lives were lost.
// The player sees the unused gold in the wave report, on the end screen and in the HUD (orange).
test('unused gold: shown only while lives are missing and the gold buys 3 crossbows', () => {
  const cost = CONFIG.buildings.crossbow.cost;
  assert.equal(idleGold(704, 20, 20), null, 'no lives missing');
  assert.equal(idleGold(3 * cost - 1, 10, 20), null, 'less than 3 crossbows');
  // QA 2026-12-03: at most CONFIG.stats.idleMaxTowers crossbows, the rest goes into upgrades (capped).
  assert.deepEqual(idleGold(704, 0, 20), { gold: 704, towers: CONFIG.stats.idleMaxTowers, limited: false, capped: true });
  assert.deepEqual(idleGold(5 * cost, 0, 20), { gold: 5 * cost, towers: 5, limited: false });
  const s = createState(1);
  s.phase = 'lost';
  s.lives = 0;
  s.gold = 704;
  assert.deepEqual(summarize(s).idle, { gold: 704, towers: 6, limited: false, capped: true });
  s.phase = 'won';
  s.lives = 12;
  assert.equal(summarize(s).idle, null, 'no reproach after a victory');
});

test('wave report names the unused gold after a wave that cost lives', () => {
  const s = createState(1);
  s.gold = 400;
  s.stats = undefined;
  const st = summarize(s); // ensures stats
  assert.ok(st);
  s.stats.history.push({ wave: 1, lives: 20, gold: 100 }, { wave: 2, lives: 14, gold: 400 });
  assert.deepEqual(waveReport(s).idle, { gold: 400, towers: 6, limited: false, capped: true });
  s.stats.history.push({ wave: 3, lives: 14, gold: 600 });
  assert.equal(waveReport(s).idle, null, 'a clean wave brings no reproach');
});
