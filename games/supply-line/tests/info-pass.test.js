// Info pass (FEEDBACK, Design-Grundsätze 8 und 9): before/after of tower upgrades and the HUD goal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { upgradeDelta, damagePerMinute, statsFor } from '../src/sim/towers.js';
import { goalModel } from '../src/campaign.js';

test('upgrade preview lists only the stats that change, with before and after', () => {
  const d = upgradeDelta('flamer', [0, 0], 1); // Hochdruck: range +0,8
  assert.deepEqual(d.rows.map((r) => r.key), ['range']);
  assert.equal(d.rows[0].from, CONFIG.buildings.flamer.tower.range);
  assert.equal(d.rows[0].to, statsFor('flamer', 0, 1).range);
  assert.equal(d.dpm[0], d.dpm[1], 'range alone does not change the damage per minute');
  // SL-026: Langer Lauf also hits harder – and needs more bolts for it (stronger, but hungrier).
  const far = upgradeDelta('crossbow', [0, 0], 0);
  assert.deepEqual(far.rows.map((r) => r.key), ['damage', 'range', 'ammo']);
  assert.ok(far.dpm[1] > far.dpm[0]);
});

test('upgrade preview shows the cost of a tier too (slower fire, more ammo)', () => {
  const d = upgradeDelta('crossbow', [2, 0], 0); // Scharfschütze
  const keys = Object.fromEntries(d.rows.map((r) => [r.key, r]));
  assert.ok(keys.rate.to < keys.rate.from, 'slower');
  // v0.50.1: „Verbrauch“ is ammo per minute – 2 bolts per shot, but much slower → fewer bolts per minute.
  assert.ok(keys.ammo.to < keys.ammo.from, 'fewer bolts per minute');
  assert.ok(keys.damage.to > keys.damage.from);
});

test('fire rate tiers raise the damage per minute; the top tier has no preview', () => {
  const d = upgradeDelta('crossbow', [0, 0], 1);
  assert.ok(d.dpm[1] > d.dpm[0] * 1.4);
  assert.equal(upgradeDelta('crossbow', [0, 4], 1), null, 'after the Meisterstück (tier 4, SLC-017) nothing comes');
  assert.equal(upgradeDelta('sawmill', [0, 0], 0), null);
});

test('damage per minute counts every enemy one shot hits', () => {
  const one = damagePerMinute({ damage: 10, interval: 1, multi: 1, chain: 0, burnDps: 0 });
  assert.equal(one, 600);
  assert.equal(damagePerMinute({ damage: 10, interval: 1, multi: 3, chain: 0, burnDps: 0 }), 1800);
  assert.equal(damagePerMinute({ damage: 10, interval: 1, multi: 1, chain: 2, burnDps: 0 }), 1800);
});

test('HUD goal: one segment per wave, the running wave, boss marks and stars of the lives left', () => {
  const g = goalModel({ done: 4, running: true, total: 14, lives: 15, startLives: 20, bossWaves: [14] });
  assert.equal(g.segments.length, 14);
  assert.deepEqual(g.segments.slice(3, 6).map((s) => s.state), ['done', 'now', 'todo']);
  assert.equal(g.segments[13].boss, true);
  assert.equal(g.stars, 2, 'victory + lives (15 of 20), no challenge');
  assert.equal(goalModel({ done: 4, running: false, total: 14, lives: 20, startLives: 20 }).segments[4].state, 'todo');
  const kept = { text: 'Höchstens 4 Depots', value: 2, n: 4, broken: false };
  assert.equal(goalModel({ done: 0, running: false, total: 14, lives: 20, startLives: 20, challenge: kept }).stars, 3);
  const lost = goalModel({ done: 0, running: false, total: 14, lives: 20, startLives: 20, challenge: { ...kept, broken: true } });
  assert.deepEqual(lost.marks, { win: true, lives: true, challenge: false });
  assert.equal(goalModel({ done: 3, running: false, total: 14, lives: 0, startLives: 20 }).stars, 0);
});

test('every good has its own icon, and so do the tower effects', async () => {
  const { hasIcon } = await import('../src/icons.js');
  for (const g of Object.keys(CONFIG.goods)) assert.ok(hasIcon(g), `icon for ${g}`);
  for (const k of ['damage', 'rate', 'range', 'splash', 'pierce', 'burn', 'chain']) assert.ok(hasIcon(k), `icon for ${k}`);
});

test('SL-024 wave report: numbers of the last wave are differences, not match totals', async () => {
  const { playBot, SOLID_B } = await import('./helpers.js');
  const { waveReport, summarize } = await import('../src/sim/stats.js');
  const s = playBot(SOLID_B, { untilWave: 4, seed: 4 });
  const r = waveReport(s);
  const h = s.stats.history;
  assert.equal(r.wave, h[h.length - 1].wave);
  assert.equal(r.series.length, h.length);
  assert.equal(r.series.reduce((a, x) => a + x.earned, 0), h[h.length - 1].earned, 'the bars add up to the gold earned so far');
  assert.ok(r.earned > 0 && r.earned < s.stats.earned, 'one wave earns less than the whole match');
  assert.ok(r.delivered > 0 && r.delivered <= s.stats.delivered);
  assert.ok(r.supply >= 0 && r.supply <= 100);
  assert.ok(r.top && CONFIG.buildings[r.top.type].tower, 'best tower of the wave');
  assert.equal(r.lost, Math.max(0, h[h.length - 2].lives - h[h.length - 1].lives));
  assert.ok(summarize(s), 'end screen still works');
});

test('SL-024 wave report: old history entries without the new fields count as 0', async () => {
  const { createState } = await import('../src/sim/state.js');
  const { waveReport } = await import('../src/sim/stats.js');
  const s = createState(1, 'kohlental', 'normal');
  assert.equal(waveReport(s), null);
  s.stats.history = [{ wave: 1, lives: 20, gold: 100, leaked: 0, time: 30 }, { wave: 2, lives: 18, gold: 150, leaked: 2, time: 60, earned: 90 }];
  const r = waveReport(s);
  assert.equal(r.earned, 90);
  assert.equal(r.lost, 2);
  assert.equal(r.top, null);
  assert.equal(r.supply, 100);
});

test('Spielgefühl: the wave report counts the waves in a row without a lost life', async () => {
  const { createState } = await import('../src/sim/state.js');
  const { waveReport } = await import('../src/sim/stats.js');
  const s = createState(1, 'kohlental', 'normal');
  const start = s.lives;
  const at = (wave, lives) => ({ wave, lives, gold: 0, leaked: 0, time: wave * 30 });
  s.stats.history = [at(1, start)];
  assert.equal(waveReport(s).clean, 1);
  s.stats.history = [at(1, start), at(2, start), at(3, start - 2), at(4, start - 2), at(5, start - 2), at(6, start - 2)];
  assert.equal(waveReport(s).clean, 3, 'waves 4–6 after the loss in wave 3');
  s.stats.history.push(at(7, start - 3));
  assert.equal(waveReport(s).clean, 0, 'a loss ends the streak');
  assert.ok(CONFIG.stats.cleanStreak >= 2, 'one clean wave is no streak yet');
});

test('SL-027 research tree: every node has an icon, the tree fits three rows, every predecessor sits higher', async () => {
  const { hasTechIcon } = await import('../src/icons.js');
  const { techDepth } = await import('../src/sim/tech.js');
  const nodes = CONFIG.tech.nodes;
  for (const [id, n] of Object.entries(nodes)) {
    assert.ok(hasTechIcon(id), `icon for ${id}`);
    const d = techDepth(id);
    assert.ok(d <= 2, `${id} depth ${d}`);
    for (const r of n.requires) assert.ok(techDepth(r) < d, `${r} above ${id}`);
  }
  assert.equal(techDepth('chainD'), 2);
  assert.equal(techDepth('service'), 1); // needs Kette B from another branch
});

test('QA gate: the exit gate sits just inside the map where the main route leaves it', async () => {
  const { getMap, gateSpot } = await import('../src/sim/map.js');
  for (const id of Object.keys(CONFIG.maps)) {
    const m = getMap(id);
    const g = gateSpot(m);
    assert.ok(g.x > 0 && g.y > 0 && g.x < m.cols && g.y < m.rows, `${id}: gate on the map (${g.x}, ${g.y})`);
    const end = m.routes[0].pts.at(-1);
    assert.ok(Math.hypot(end[0] - g.x, end[1] - g.y) < 3, `${id}: gate near the route end`);
  }
  const k = gateSpot(getMap('kohlental'));
  assert.equal(k.dx, 1);
});
