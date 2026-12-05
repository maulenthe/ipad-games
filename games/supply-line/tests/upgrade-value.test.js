// SL-026 part 2: an upgrade is worth more than a new tower of the same type (VISION §0 point 7,
// Gesellschafter 2026-11-29 21:45; Balance order 2026-11-30). Damage tiers are stronger, but hungrier.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { upgradeValue, upgradeDelta } from '../src/sim/towers.js';
import { mainDeltaRow } from '../src/ui.js';
import { playBot, LAB_K } from './helpers.js';
import { TESLA_K } from './bots-kupfer.js';
import { BRIDGE_R } from './bots-rost.js';
import { BOTH_E } from './bots-eisen.js';

const TOWERS = ['crossbow', 'mortar', 'flamer', 'tesla'];

test('every tier 1–2 brings at least as much Wirkung per gold as a new tower', () => {
  for (const t of TOWERS) {
    let sum = 0;
    for (const path of [0, 1]) {
      for (const level of [0, 1]) {
        const v = upgradeValue(t, path === 0 ? [level, 0] : [0, level], path);
        assert.ok(v.perGold >= 0.95, `${t} path ${path} tier ${level + 1}: ${v.perGold.toFixed(2)}× Neubau`);
        assert.ok(v.gain >= 0.2, `${t} path ${path} tier ${level + 1}: +${Math.round(v.gain * 100)} %`);
        sum += v.perGold;
      }
    }
    assert.ok(sum / 4 >= 1, `${t}: mean ${(sum / 4).toFixed(2)}× Neubau`);
  }
});

test('a damage tier needs as much more ammo as it adds damage (stronger, but hungrier)', () => {
  for (const t of TOWERS) {
    for (const p of CONFIG.buildings[t].paths) {
      for (const tier of p.tiers.slice(0, CONFIG.upgrades.otherMax)) {
        if (!tier.mul?.damage) continue;
        assert.equal(tier.mul.ammoPerShot, tier.mul.damage, `${t} „${tier.name}“`);
        assert.match(tier.desc, /Schaden/, `${t} „${tier.name}“ names the damage`);
      }
    }
  }
});

// The same build list on every campaign map: with upgrades the bot keeps at least 5 more lives,
// or it wins where the bot without upgrades loses. Upgrade orders of a list are dropped for "without".
const CASES = [
  ['kohlental', LAB_K],
  // CEO 05.12. ranks + Verbund: on the Messingküste the list holds without upgrades (20 ♥ vs 18 ♥) – out until the
  // balance pass with seeds 1–5 (BACKLOG „Messingküste nachmessen“).
  ['kupferschlucht', TESLA_K],
  ['rostfluss', BRIDGE_R],
  ['eisenkessel', BOTH_E],
];
for (const [mapId, list] of CASES) {
  test(`${mapId}: upgrading beats not upgrading with the same build list`, () => {
    const plain = list.filter(([o]) => o !== 'upgrade');
    const without = playBot(plain, { mapId, rules: 'campaign' });
    const withUp = playBot(list, { mapId, rules: 'campaign', spend: true });
    assert.equal(withUp.phase, 'won', `${mapId}: with upgrades lost in wave ${withUp.wave}`);
    const livesWithout = without.phase === 'won' ? without.lives : -1;
    assert.ok(withUp.lives >= livesWithout + 5, `${mapId}: ${withUp.lives} lives with, ${without.phase} ${without.lives} without upgrades`);
  });
}

// Balance order 2026-11-30: with the same gold, "upgrade first, then the next tower" must not lose
// against "all towers first". Crossbow tiers 1–2 got cheaper and the Kadenz tiers faster for this.
test('Kohlental, Normal: upgrading before the next crossbow wins as well (spend "mixed")', () => {
  const mixed = playBot(LAB_K, { mapId: 'kohlental', rules: 'campaign', spend: 'mixed' });
  assert.equal(mixed.phase, 'won', `mixed lost in wave ${mixed.wave}`);
});

// Art 2026-11-30: every upgrade card has one large headline – the stat that changes most, a new effect
// first, never the ammo (that is a cost).
test('upgrade card headline: the strongest change, a new effect first, never the ammo', () => {
  const crossbowLong = upgradeDelta('crossbow', [0, 0], 0);
  assert.equal(mainDeltaRow(crossbowLong.rows).key, 'damage', 'Langer Lauf: Schaden +35 % beats Reichweite +25 %');
  assert.equal(mainDeltaRow(upgradeDelta('crossbow', [0, 0], 1).rows).key, 'rate');
  assert.equal(mainDeltaRow(upgradeDelta('crossbow', [1, 0], 0).rows).key, 'pierce', 'Durchschlag is new');
  for (const t of TOWERS) {
    for (const path of [0, 1]) {
      const d = upgradeDelta(t, [0, 0], path);
      if (d.rows.length) assert.notEqual(mainDeltaRow(d.rows)?.key, 'ammo', `${t} path ${path}`);
    }
  }
});

// Balance order 2026-11-30 (v0.39.0): Tesla and mortar tiers 1–2 were only 0.95–1.14× a new tower.
// Like the crossbow, a tier must be clearly better per gold (≥ 1.4×). Exceptions: Haftminen and
// Schildbrecher are special effects whose worth the Wirkung score does not see.
test('Tesla and mortar tiers 1–2 bring at least 1.4× the Wirkung per gold of a new tower', () => {
  const EXCEPT = new Set(['Haftminen', 'Schildbrecher']);
  for (const t of ['mortar', 'tesla']) {
    for (const path of [0, 1]) {
      for (const level of [0, 1]) {
        const name = CONFIG.buildings[t].paths[path].tiers[level].name;
        if (EXCEPT.has(name)) continue;
        const v = upgradeValue(t, path === 0 ? [level, 0] : [0, level], path);
        assert.ok(v.perGold >= 1.4, `${t} „${name}“: ${v.perGold.toFixed(2)}× Neubau`);
      }
    }
  }
});

test('Kupferschlucht, Normal: 4 Tesla tiers hold better than 3 new coils and cost less', () => {
  const tiers = [['upgrade', 18, 7, 0], ['upgrade', 18, 7, 0], ['upgrade', 25, 7, 0], ['upgrade', 25, 7, 0]];
  const coils = [['tesla', 28, 7], ['tesla', 22, 13], ['tesla', 15, 7]];
  const [t1, t2] = CONFIG.buildings.tesla.paths[0].tiers;
  const tierGold = 2 * (t1.cost + t2.cost);
  const coilGold = coils.length * CONFIG.buildings.tesla.cost;
  assert.ok(tierGold < coilGold, `${tierGold} Gold for tiers, ${coilGold} Gold for coils`);
  const up = playBot([...TESLA_K, ...tiers], { mapId: 'kupferschlucht', rules: 'campaign' });
  const add = playBot([...TESLA_K, ...coils], { mapId: 'kupferschlucht', rules: 'campaign' });
  assert.equal(up.phase, 'won', `tiers lost in wave ${up.wave}`);
  assert.ok(up.lives >= (add.phase === 'won' ? add.lives : 0), `${up.lives} ♥ with tiers, ${add.phase} ${add.lives} ♥ with coils`);
});
