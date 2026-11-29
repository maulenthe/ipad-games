// SL-013: difficulty levels (Leicht / Normal / Eisern), records per map and difficulty,
// endless mode after the victory (VISION §3.5, §10).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { deserialize, serialize } from '../src/sim/save-format.js';
import { startWave, checkWaveEnd, waveSpec, waveGroups, waveCount, waveValue } from '../src/sim/waves.js';
import { level, startLives } from '../src/sim/difficulty.js';
import { summarize } from '../src/sim/stats.js';
import { enterResult, recordText, recordOf, normalizeBest } from '../src/records.js';
import { run, playBot, PASSIVE, SOLID, SOLID_D } from './helpers.js';

const L = CONFIG.difficulty.levels;
const count = (num) => waveGroups(num).reduce((n, g) => n + g.count, 0);

/** A won match at the last wave (no need to play 40 waves for the endless rules). */
function wonState(difficulty = 'normal') {
  const s = createState(3, 'kohlental', difficulty);
  s.wave = waveCount();
  s.phase = 'won';
  return s;
}

test('difficulty: start gold, lives and enemy HP follow the level', () => {
  for (const id of CONFIG.difficulty.order) {
    const s = createState(1, 'kohlental', id);
    const l = level(id);
    assert.equal(s.difficulty, id);
    assert.equal(s.gold, l.gold);
    assert.equal(s.lives, l.lives);
    assert.equal(startLives(s), l.lives);
    startWave(s, false);
    assert.equal(s.waveHp, CONFIG.waves.list[0].hp * l.hp);
  }
  assert.ok(level('easy').hp < 1 && level('iron').hp > 1);
  assert.ok(level('easy').lives > level('normal').lives && level('iron').lives < level('normal').lives);
  // Normal keeps the economy values, an unknown id falls back to the default.
  assert.equal(level('normal').gold, CONFIG.economy.startGold);
  assert.equal(level('normal').lives, CONFIG.economy.startLives);
  assert.equal(createState(1, 'kohlental', 'quatsch').difficulty, CONFIG.difficulty.default);
});

test('difficulty: every blurb names the real values (STANDARDS §10: konkret)', () => {
  for (const id of CONFIG.difficulty.order) {
    const l = level(id);
    assert.ok(l.blurb.includes(`${l.lives} Leben`), `${id}: lives`);
    assert.ok(l.blurb.includes(`${l.gold} Gold`), `${id}: gold`);
    if (l.hp !== 1) assert.ok(l.blurb.includes(`${Math.round(Math.abs(l.hp - 1) * 100)} %`), `${id}: HP`);
    assert.ok(L[id].name.length > 0);
  }
});

test('endless: waves after the list repeat the cycle with more enemies and more HP', () => {
  const last = CONFIG.waves.list.length;
  const [from, to] = CONFIG.waves.endless.cycle;
  assert.ok(waveSpec(last + 1).hp > waveSpec(last).hp);
  for (let n = last + 1; n < last + 25; n++) assert.ok(waveSpec(n + 1).hp > waveSpec(n).hp, `HP grows in wave ${n + 1}`);
  // Wave 41 uses the groups of wave 31, with more enemies in about the same time.
  assert.ok(count(last + 1) > count(from));
  assert.ok(waveValue(last + 1) > waveValue(from));
  // Every cycle ends with the boss wave: the Leviathan comes again in wave 50, 60 … (always 1).
  const boss = (n) => waveGroups(n).filter((g) => CONFIG.enemies[g.type].boss);
  assert.equal(boss(last + (to - from + 1)).length, 1);
  assert.equal(boss(last + 2 * (to - from + 1))[0].count, 1);
  assert.equal(boss(last + 1).length, 0);
  assert.equal(waveSpec(0), null);
});

test('endless: only after the victory; the match then goes on and ends with the lives', () => {
  const fresh = createState(1);
  assert.equal(applyAction(fresh, { type: 'endless' }).ok, false);
  const s = wonState();
  assert.equal(applyAction(s, { type: 'startWave' }).ok, false, 'no wave after the victory without endless');
  assert.equal(applyAction(s, { type: 'endless' }).ok, true);
  assert.equal(s.endless, true);
  assert.equal(s.phase, 'build');
  assert.equal(s.countdown, CONFIG.waves.buildSeconds);
  assert.equal(applyAction(s, { type: 'endless' }).ok, false, 'only once');
  // Wave 41 starts and has the endless groups.
  assert.equal(applyAction(s, { type: 'startWave' }).ok, true);
  assert.equal(s.wave, waveCount() + 1);
  assert.equal(s.spawnQueue.length, count(waveCount() + 1));
  assert.ok(s.waveHp > CONFIG.waves.list[CONFIG.waves.list.length - 1].hp);
  // A cleared endless wave goes back to the build phase, not to "won".
  s.spawnQueue = [];
  s.enemies = [];
  checkWaveEnd(s);
  assert.equal(s.phase, 'build');
  // The lives run out: the match ends, the statistics count it as an endless run after a victory.
  startWave(s, false);
  s.lives = 0;
  checkWaveEnd(s);
  assert.equal(s.phase, 'lost');
  const m = summarize(s);
  assert.equal(m.won, true);
  assert.equal(m.endless, true);
  assert.equal(m.wave, waveCount() + 2);
  assert.equal(m.tip, CONFIG.stats.tips.endless.replace('{n}', '1'));
  assert.equal(m.difficulty, 'Normal');
});

test('endless: a played endless run ends in an endless wave, never with a second victory', () => {
  // A won state with a small defence: the endless waves outgrow it. The match ends with the lives.
  const s = wonState('normal');
  for (const [building, col, row] of [['sawmill', 11, 7], ['boltshop', 10, 9], ['crossbow', 9, 5], ['crossbow', 8, 10], ['crossbow', 7, 6]]) {
    applyAction(s, { type: 'build', building, col, row });
  }
  s.lives = 50;
  applyAction(s, { type: 'endless' });
  run(s, 1200);
  assert.equal(s.phase, 'lost');
  assert.ok(s.wave > waveCount(), `lost in endless wave ${s.wave}`);
});

test('records per map and difficulty; v0.10 records count as "Normal"; endless record text', () => {
  const v010 = { kohlental: { wave: 40, won: true, lives: 3 }, messingkueste: { wave: 12, won: false, lives: 0 } };
  const best = normalizeBest(v010);
  assert.deepEqual(best.kohlental, { normal: { wave: 40, won: true, lives: 3 } });
  assert.deepEqual(normalizeBest(best), best, 'already normalized stays the same');
  // Each difficulty keeps its own record.
  let r = enterResult(best, 'kohlental', { wave: 9, won: false, lives: 0 }, 'iron');
  assert.equal(r.badge, null, 'first match on Eisern');
  assert.equal(recordText(recordOf(r.best, 'kohlental', 'iron')), 'Welle 9');
  assert.equal(recordText(recordOf(r.best, 'kohlental', 'normal')), 'Sieg mit 3 Leben');
  assert.equal(recordOf(r.best, 'kohlental', 'easy'), undefined);
  // An endless run beats a plain victory: it reached more waves.
  r = enterResult(r.best, 'kohlental', { wave: 47, won: true, lives: 0 }, 'normal');
  assert.deepEqual(r.badge, { isNew: true });
  assert.equal(recordText(recordOf(r.best, 'kohlental', 'normal')), 'Endlos bis Welle 47');
  assert.equal(recordText(recordOf(r.best, 'kohlental', 'iron')), 'Welle 9');
});

test('migration v11 -> v12: old matches play on "Normal" without endless mode', () => {
  const s = createState(5);
  startWave(s, false);
  run(s, 4);
  const old = JSON.parse(serialize(s));
  old.saveVersion = 11;
  delete old.difficulty;
  delete old.endless;
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.equal(back.difficulty, 'normal');
  assert.equal(back.endless, false);
  run(back, 5);
});

test('balance Leicht: a passive start and a crossbow-only defence last longer than on Normal', () => {
  const pN = playBot(PASSIVE, { untilWave: 12 });
  const pE = playBot(PASSIVE, { untilWave: 12, difficulty: 'easy' });
  assert.equal(pN.phase, 'lost');
  assert.ok(pE.wave > pN.wave, `passive: Leicht wave ${pE.wave} > Normal wave ${pN.wave}`);
  const xN = playBot(SOLID, { untilWave: 25 });
  const xE = playBot(SOLID, { untilWave: 25, difficulty: 'easy' });
  assert.equal(xN.phase, 'lost');
  assert.ok(xE.wave > xN.wave, `crossbows only: Leicht wave ${xE.wave} > Normal wave ${xN.wave}`);
});

test('balance Eisern: the solid bot that wins on Normal does not win', () => {
  const s = playBot(SOLID_D, { spend: true, difficulty: 'iron', untilWave: 20 });
  assert.equal(s.phase, 'lost', `Eisern: lost in wave ${s.wave}`);
  assert.equal(s.lives, 0);
});
