// Info pass (FEEDBACK, Design-Grundsätze 8 und 9): before/after of tower upgrades and the HUD goal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { upgradeDelta, damagePerMinute, statsFor } from '../src/sim/towers.js';
import { goalModel, livesForStars, starsFor } from '../src/campaign.js';

test('upgrade preview lists only the stats that change, with before and after', () => {
  const d = upgradeDelta('crossbow', [0, 0], 0); // Langer Lauf: range +0,8
  assert.deepEqual(d.rows.map((r) => r.key), ['range']);
  assert.equal(d.rows[0].from, CONFIG.buildings.crossbow.tower.range);
  assert.equal(d.rows[0].to, statsFor('crossbow', 1, 0).range);
  assert.equal(d.dpm[0], d.dpm[1], 'range alone does not change the damage per minute');
});

test('upgrade preview shows the cost of a tier too (slower fire, more ammo)', () => {
  const d = upgradeDelta('crossbow', [2, 0], 0); // Scharfschütze
  const keys = Object.fromEntries(d.rows.map((r) => [r.key, r]));
  assert.ok(keys.rate.to < keys.rate.from, 'slower');
  assert.ok(keys.ammo.to > keys.ammo.from, 'more bolts per shot');
  assert.ok(keys.damage.to > keys.damage.from);
});

test('fire rate tiers raise the damage per minute; the top tier has no preview', () => {
  const d = upgradeDelta('crossbow', [0, 0], 1);
  assert.ok(d.dpm[1] > d.dpm[0] * 1.4);
  assert.equal(upgradeDelta('crossbow', [0, 3], 1), null);
  assert.equal(upgradeDelta('sawmill', [0, 0], 0), null);
});

test('damage per minute counts every enemy one shot hits', () => {
  const one = damagePerMinute({ damage: 10, interval: 1, multi: 1, chain: 0, burnDps: 0 });
  assert.equal(one, 600);
  assert.equal(damagePerMinute({ damage: 10, interval: 1, multi: 3, chain: 0, burnDps: 0 }), 1800);
  assert.equal(damagePerMinute({ damage: 10, interval: 1, multi: 1, chain: 2, burnDps: 0 }), 1800);
});

test('lives for stars match starsFor at the edge', () => {
  for (const start of [10, 15, 20, 30]) {
    for (const n of [2, 3]) {
      const need = livesForStars(n, start);
      assert.equal(starsFor(true, need, start) >= n, true, `${need}/${start} gives ${n}`);
      assert.equal(starsFor(true, need - 1, start) < n, true, `${need - 1}/${start} gives less than ${n}`);
    }
  }
});

test('HUD goal: one segment per wave, the running wave, boss marks and stars of the lives left', () => {
  const g = goalModel({ done: 4, running: true, total: 14, lives: 15, startLives: 20, bossWaves: [14] });
  assert.equal(g.segments.length, 14);
  assert.deepEqual(g.segments.slice(3, 6).map((s) => s.state), ['done', 'now', 'todo']);
  assert.equal(g.segments[13].boss, true);
  assert.equal(g.stars, 2);
  assert.equal(goalModel({ done: 4, running: false, total: 14, lives: 20, startLives: 20 }).segments[4].state, 'todo');
  assert.equal(goalModel({ done: 0, running: false, total: 14, lives: 20, startLives: 20 }).stars, 3);
  assert.equal(goalModel({ done: 3, running: false, total: 14, lives: 0, startLives: 20 }).stars, 0);
});

test('every good has its own icon, and so do the tower effects', async () => {
  const { hasIcon } = await import('../src/icons.js');
  for (const g of Object.keys(CONFIG.goods)) assert.ok(hasIcon(g), `icon for ${g}`);
  for (const k of ['damage', 'rate', 'range', 'splash', 'pierce', 'burn', 'chain']) assert.ok(hasIcon(k), `icon for ${k}`);
});
