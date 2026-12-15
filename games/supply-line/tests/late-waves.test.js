// Gesellschafter 07.12. („länger und tiefer“): chapter II maps have 20–24 waves, chapter III maps 25–30. The late
// waves stand before the finale, their pressure rises, and finite fields last for the longer match.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { longer } from '../src/latewaves.js';
import { waveSpec, planHp, waveCount } from '../src/sim/waves.js';
import { playBot } from './helpers.js';
import { ACID_S, BOWS_S } from './bots-salz.js';
import { LINK_V, SPLIT_V } from './bots-vor.js';

const ctx = (mapId) => ({ rules: 'campaign', mapId });

test('longer(): the old waves stay, the late waves follow the skeleton, the finale moves behind them', () => {
  const out = longer([1, 2, { wave: 3, add: [['beetle', 2, 1, 0]] }, { wave: 3, add: [['colossus', 1, 1, 0]] }], [null, [['flyer', 4, 1, 0]]]);
  assert.deepEqual(out, [1, 2, { wave: 3, add: [['beetle', 2, 1, 0]] }, 4, { wave: 5, add: [['flyer', 4, 1, 0]] }, { wave: 6, add: [['colossus', 1, 1, 0]] }]);
});

test('wave counts: chapter I 14–18 (Kohlental stays short), chapter II 20–24, chapter III 25–30; the finale keeps its boss', () => {
  assert.equal(waveCount(ctx('kohlental')), 14, 'the first map stays short');
  CONFIG.campaign.order.forEach((id, k) => {
    const n = waveCount(ctx(id));
    const [lo, hi] = k < 5 ? [14, 18] : k < 10 ? [20, 24] : [25, 30];
    assert.ok(n >= lo && n <= hi, `${id}: ${n} waves`);
    assert.ok(waveSpec(n, ctx(id)).groups.some(([type]) => CONFIG.enemies[type].boss), `${id}: boss in the finale`);
  });
});

test('the pressure rises through the late waves: total enemy HP of the finale is above the first late wave', () => {
  const total = (id, num) => waveSpec(num, ctx(id)).groups.reduce((sum, [type, count]) => sum + CONFIG.enemies[type].hp * count, 0)
    * waveSpec(num, ctx(id)).hp * planHp(ctx(id), num);
  for (const id of CONFIG.campaign.order.slice(5)) {
    const n = waveCount(ctx(id));
    const late = (CONFIG.maps[id].campaign.late ?? (CONFIG.campaign.order.indexOf(id) < 10 ? CONFIG.campaign.late.c2 : CONFIG.campaign.late.c3).waves).length;
    const first = total(id, n - late);
    assert.ok(total(id, n) > first, `${id}: finale ${Math.round(total(id, n))} vs first late wave ${Math.round(first)}`);
    assert.ok(total(id, n - 1) >= first * 0.9, `${id}: no dip before the finale`);
  }
});

test('a second chain does at least as well as crossbows alone on the long maps (Salzküste, Vorposten)', (t) => {
  const salt = { mapId: 'salzkueste', rules: 'campaign', spend: true, grow: true }; // 09.12.: late waves need the gold
  const acid = playBot(ACID_S, salt);
  const bows = playBot(BOWS_S, salt);
  assert.equal(acid.phase, 'won');
  assert.ok(bows.phase === 'lost' || acid.lives >= bows.lives, `acid ${acid.lives} ♥, crossbows ${bows.phase} ${bows.lives} ♥`);
  const post = { mapId: 'vorposten', rules: 'campaign', spend: 'mixed', grow: true }; // 15.12.: late gold must be built
  const mortar = playBot(LINK_V, post);
  const split = playBot(SPLIT_V, post);
  assert.equal(mortar.phase, 'won');
  assert.ok(split.phase === 'lost' || mortar.lives >= split.lives, `mortars ${mortar.lives} ♥, crossbows ${split.phase} ${split.lives} ♥`);
  for (const s of [acid, mortar]) assert.ok(s.time <= 46 * 60, `${(s.time / 60).toFixed(1)} min`);
  t.diagnostic(`Salzküste: Säure ${acid.lives} ♥, nur Armbrüste ${bows.phase} W${bows.wave} · Vorposten: Mörser ${mortar.lives} ♥, nur Armbrüste ${split.phase} W${split.wave}`);
});
