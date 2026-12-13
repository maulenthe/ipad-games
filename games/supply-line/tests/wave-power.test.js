// QA-Spaß 12.12. („ich tippe einfach immer auf Grün“): the upgrade card counts against the next wave, the table
// compares it with the finale – Kadenz wins the early swarms, Präzision the late, tough waves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/sim/state.js';
import { statsFor, towerPower } from '../src/sim/towers.js';
import { waveHit, wavePower, compareWaves, upgradeWavePower } from '../src/sim/wavepower.js';
import { bossCompare } from '../src/infomodel.js';
import { tr } from '../src/i18n.js';

const at = (map, wave, phase = 'build') => Object.assign(createState(1, map, 'normal', 'campaign'), { wave, phase });
const gain = (pw) => pw[1] / pw[0];

test('a hit counts only what it takes: overkill on swarms, armour on beetles', () => {
  const s = at('ausgeschoepft', 0);
  const hard = statsFor('crossbow', 1, 0); // Langer Lauf: 9,45 damage
  // wave 1 is swarms: the harder bolt kills no faster, the extra damage is lost
  assert.ok(waveHit(hard, 1, s) < hard.damage);
  assert.ok(wavePower(hard, 1, s) < towerPower(hard));
  // a flak hits nothing in a ground wave, a mortar nothing in an air wave
  assert.equal(waveHit(statsFor('flak', 0, 0), 1, s), null);
  assert.ok(waveHit(statsFor('crossbow', 0, 0), 1, s) > 0);
});

test('Kadenz leads now, Präzision in the finale (Ausgeschöpft, crossbow tier 1)', () => {
  const s = at('ausgeschoepft', 0);
  const p = upgradeWavePower('crossbow', [0, 0], 0, s);
  const k = upgradeWavePower('crossbow', [0, 0], 1, s);
  assert.ok(gain(k.now) > gain(p.now) * 1.1, 'the faster bolt wins the swarms of wave 1');
  assert.ok(gain(p.end) > gain(k.end) * 1.1, 'the harder bolt wins the last wave');
  const cmp = bossCompare([{ name: 'Präzision', next: {}, delta: { power: p.now }, end: p.end },
    { name: 'Kadenz', next: {}, delta: { power: k.now }, end: k.end }], compareWaves(s));
  assert.equal(cmp.nowLabel, 'Jetzt (W1)');
  assert.equal(cmp.label, `Finale (W${compareWaves(s).end})`);
  assert.deepEqual(cmp.items.map((x) => [x.nowBest, x.best]), [[false, true], [true, false]]);
});

test('the table compares the next wave in the build phase, the running wave in a wave, nothing in endless', () => {
  const s = at('kohlental', 3);
  assert.deepEqual(compareWaves(s), { now: 4, end: 14 });
  s.phase = 'wave';
  assert.deepEqual(compareWaves(s), { now: 3, end: 14 });
  s.wave = 14;
  assert.deepEqual(compareWaves(s), { now: 14, end: null }, 'in the last wave there is no second row');
  s.endless = true;
  assert.deepEqual(compareWaves(s), { now: null, end: null });
  assert.deepEqual(upgradeWavePower('crossbow', [0, 0], 0, s), { now: null, end: null }, 'the card keeps its Wirkung');
  // without a finale row there is no table (one row would only repeat the card)
  assert.equal(bossCompare([{ name: 'a', next: {}, delta: { power: [1, 2] } }, { name: 'b', next: {}, delta: { power: [1, 2] } }], { now: 3, end: null }), null);
});

test('English labels', () => {
  assert.equal(tr('en', 'Jetzt (W{n})', { n: 9 }), 'Now (W9)');
  assert.equal(tr('en', 'Finale (W{n})', { n: 14 }), 'Finale (W14)');
});
