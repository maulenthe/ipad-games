// SL-002: wave rhythm – call early bonus, wave preview, 40-wave skeleton, swarm enemy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { earlyBonus, wavePreview, waveValue, waveGroups, waveCount } from '../src/sim/waves.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { DT, run } from './helpers.js';

const W = CONFIG.waves;

test('40-wave skeleton with all enemy types so far, victory wave from config', () => {
  assert.equal(W.list.length, 40);
  const types = new Set(W.list.flatMap((w) => w.groups.map((g) => g[0])));
  assert.deepEqual([...types].sort(), ['beetle', 'colossus', 'flyer', 'healer', 'leviathan', 'runner', 'shield', 'swarm']);
  for (let i = 1; i < W.list.length; i++) assert.ok(W.list[i].hp >= W.list[i - 1].hp, `hp rises at wave ${i + 1}`);
  assert.equal(waveCount(), W.victoryWave);
});

test('early bonus = share of wave value + gold per remaining second', () => {
  const s = createState(1);
  s.countdown = 40.6;
  const expected = Math.floor(waveValue(1) * W.earlyValueShare) + Math.floor(40.6 * W.earlyPerSecond);
  assert.equal(earlyBonus(s), expected);
  const gold = s.gold;
  const r = applyAction(s, { type: 'startWave' });
  assert.equal(r.ok, true);
  assert.equal(r.bonus, expected);
  assert.equal(s.gold, gold + expected);
  assert.equal(s.stats.earlyGold, expected);
  assert.equal(earlyBonus(s), 0, 'no bonus while a wave runs');
});

test('waiting for the countdown pays no early bonus', () => {
  const s = createState(1);
  const gold = s.gold;
  s.countdown = DT / 2;
  step(s, DT);
  assert.equal(s.phase, 'wave');
  assert.equal(s.gold, gold);
});

test('calling early costs stockpile time: fewer bolts than waiting', () => {
  const setup = () => {
    const s = createState(1);
    s.buildings[0].store.bolts = 0;
    applyAction(s, { type: 'build', building: 'sawmill', col: 11, row: 7 });
    applyAction(s, { type: 'build', building: 'boltshop', col: 10, row: 9 });
    return s;
  };
  const bolts = (s) => s.buildings.reduce((n, b) => n + (b.store?.bolts ?? 0) + (b.output?.bolts ?? 0), 0);
  const early = setup();
  run(early, 10);
  const earlyBolts = bolts(early);
  const patient = setup();
  run(patient, 60);
  assert.ok(bolts(patient) > earlyBolts + 20, `${bolts(patient)} vs ${earlyBolts}`);
});

test('wave preview lists enemy types with counts in order of appearance', () => {
  const p4 = wavePreview(4);
  assert.deepEqual(p4.map((x) => x.type), ['runner', 'swarm']);
  const total = waveGroups(4).reduce((n, g) => n + g.count, 0);
  assert.equal(p4.reduce((n, x) => n + x.count, 0), total);
  assert.deepEqual(wavePreview(1), [{ type: 'runner', count: waveGroups(1)[0].count, byRoute: [waveGroups(1)[0].count] }]);
  assert.deepEqual(wavePreview(0), []);
  assert.ok(wavePreview(99).length > 0, 'endless waves (SL-013) exist after the list');
});

test('swarm: faster and more fragile than a runner', () => {
  const s = createState(1);
  spawnEnemy(s, 'runner', 1);
  spawnEnemy(s, 'swarm', 1);
  const [runner, swarm] = s.enemies;
  assert.ok(swarm.hp < runner.hp);
  s.countdown = 1e9;
  run(s, 5);
  assert.ok(swarm.pos > runner.pos * 1.4);
});

test('waves end in victory after the configured last wave', () => {
  const s = createState(1);
  s.wave = waveCount() - 1;
  s.countdown = DT / 2;
  step(s, DT);
  s.lives = 1e6; // nobody defends – just survive the leaks
  for (let i = 0; i < 600 / DT && s.phase === 'wave'; i++) step(s, DT);
  assert.equal(s.phase, 'won');
  assert.equal(applyAction(s, { type: 'startWave' }).ok, false);
});
