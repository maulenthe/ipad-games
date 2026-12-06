import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { scoreOf, scoreFrom, clearedWaves, scorePreview } from '../src/sim/score.js';

const at = (mods = [], patch = {}) => Object.assign(createState(7, 'kohlental', 'normal', 'campaign', null, mods), { wave: 8, phase: 'build', lives: 12 }, patch);

test('same state gives the same points', () => {
  assert.equal(scoreOf(at()), scoreOf(at()));
  assert.equal(scoreOf(at()), 8 * CONFIG.score.perWave + 12 * CONFIG.score.perLife);
});

test('every modifier raises the points, and they multiply', () => {
  const base = scoreOf(at());
  for (const id of Object.keys(CONFIG.modifiers)) assert.ok(scoreOf(at([id])) > base, id);
  const two = scoreOf(at(['fastEnemies', 'noResearch']));
  assert.equal(two, Math.round(base * CONFIG.modifiers.fastEnemies.score * CONFIG.modifiers.noResearch.score));
});

test('a running or lost wave does not count, a lost match keeps no lives', () => {
  assert.equal(clearedWaves(at([], { phase: 'wave' })), 7);
  assert.equal(clearedWaves(at([], { phase: 'won' })), 8);
  assert.equal(scoreOf(at([], { phase: 'lost', lives: 0 })), 7 * CONFIG.score.perWave);
  // a victory with one life beats a defeat in the last wave
  assert.ok(scoreOf(at([], { phase: 'won', lives: 1 })) > scoreOf(at([], { phase: 'lost', lives: -3 })));
});

test('more waves and more lives give more points; milestones do not count', () => {
  assert.ok(scoreOf(at([], { wave: 9 })) > scoreOf(at()));
  assert.ok(scoreOf(at([], { lives: 13 })) > scoreOf(at()));
  assert.equal(scoreOf(at([], { milestones: ['warBonds'] })), scoreOf(at()));
});

test('preview: a victory with one life and with all lives', () => {
  const p = scorePreview(15, 20, ['fastEnemies']);
  assert.equal(p.win, scoreFrom(15, 1, 1.3));
  assert.equal(p.max, scoreFrom(15, 20, 1.3));
  assert.equal(p.factor, 1.3);
});
