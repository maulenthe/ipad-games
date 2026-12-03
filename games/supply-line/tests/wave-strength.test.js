// QA (v0.24.0): the wave preview shows the strength of the next wave compared to the last one,
// and the tutorial asks for a second crossbow before wave 2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { waveStrength, strengthRatio, waveGroups, countChange } from '../src/sim/waves.js';
import { stepDone } from '../src/tutorial.js';

test('wave strength = enemy HP of the wave; ratio compares with the wave before', () => {
  const s = createState(1);
  const w1 = waveStrength(1, s);
  const manual = waveGroups(1, s).reduce((n, g) => n + g.count * CONFIG.enemies[g.type].hp, 0);
  const hp = s.rules === 'campaign' ? CONFIG.maps[s.mapId].campaign.hp ?? 1 : 1;
  assert.ok(Math.abs(w1 - manual * hp) < 1e-6, `wave 1: ${w1} vs ${manual * hp}`);
  assert.equal(strengthRatio(1, s), null, 'no ratio for wave 1');
  const r2 = strengthRatio(2, s);
  assert.ok(r2 > 1.2 && r2 < 2, `wave 2 is clearly stronger (${r2})`);
  assert.ok(Math.abs(r2 - waveStrength(2, s) / w1) < 1e-9);
  assert.equal(waveStrength(0, s), 0);
});

test('every campaign wave has a strength; classic matches work too', () => {
  const s = createState(2);
  for (let n = 1; n <= 14; n++) {
    const plain = waveGroups(n, s).reduce((x, g) => x + g.count * CONFIG.enemies[g.type].hp, 0);
    assert.ok(waveStrength(n, s) > 0 && plain > 0, `wave ${n}`);
  }
  const classic = { mapId: s.mapId, rules: 'classic' };
  assert.ok(waveStrength(3, classic) > 0, 'classic matches work too');
});

test('tutorial step "tower2" ends only with a second crossbow; the last card holds the countdown', () => {
  const step = CONFIG.tutorial.steps.find((x) => x.id === 'tower2');
  assert.equal(step.build, 'crossbow');
  assert.equal(step.count, 2);
  const s = createState(3);
  s.gold = 2000;
  applyAction(s, { type: 'build', building: 'sawmill', col: 11, row: 7 });
  applyAction(s, { type: 'build', building: 'boltshop', col: 10, row: 9 });
  assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: 9, row: 5 }).ok);
  assert.equal(stepDone(step, s), false, 'one crossbow is not enough');
  assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: 9, row: 6 }).ok);
  assert.equal(stepDone(step, s), true);
  assert.equal(CONFIG.tutorial.steps.find((x) => x.id === 'done').hold, true);
});

test('QA 2026-12-01: the preview names the enemy count and its change (more enemies need more ammo)', () => {
  const s = createState(1, 'messingkueste', 'normal', 'campaign');
  assert.equal(countChange(1, s), null, 'no change for wave 1');
  const c = countChange(9, s);
  const n = (k) => waveGroups(k, s).reduce((a, g) => a + g.count, 0);
  assert.equal(c.count, n(9));
  assert.equal(c.diff, n(9) - n(8));
  assert.ok(c.diff > 0 && strengthRatio(9, s) < 1, `wave 9: weaker by HP (${strengthRatio(9, s)}), but ${c.diff} more enemies`);
  assert.ok(c.ratio >= CONFIG.preview.moreRatio, 'the count line warns in orange');
});
