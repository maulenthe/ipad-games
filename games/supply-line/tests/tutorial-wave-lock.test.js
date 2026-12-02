// QA 2026-12-02 (Tutorial 2/10): the guided first match calls no wave before the crossbows stand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { waveLocked, stepCount, stepAt } from '../src/tutorial.js';

const from = CONFIG.tutorial.steps.findIndex((s) => s.id === CONFIG.tutorial.waveFrom);

test('wave button is locked in the build phase before the step „Rufe jetzt Welle 1“', () => {
  assert.ok(from > 0);
  for (let i = 0; i < stepCount(); i++) assert.equal(waveLocked(i, 'build'), i < from, `step ${i} ${stepAt(i).id}`);
  assert.equal(stepAt(from).until.wave, 1, 'the unlock step asks for wave 1');
  assert.ok(CONFIG.tutorial.steps.slice(0, from).some((s) => s.build === 'crossbow' && s.count === 2), 'both crossbows come before');
});

test('no lock after the tutorial or outside the build phase', () => {
  assert.equal(waveLocked('done', 'build'), false);
  assert.equal(waveLocked(null, 'build'), false);
  assert.equal(waveLocked(0, 'wave'), false, 'a running wave button only shows the front');
});

test('a tap on the locked button starts nothing and says why', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const i = main.indexOf('onStartWave()');
  const lock = main.indexOf('waveLocked(meta.tutorial, state.phase)', i);
  const start = main.indexOf("dispatch({ type: 'startWave' })", i);
  assert.ok(lock > i && lock < start, 'the lock is checked before the wave starts');
  assert.match(CONFIG.tutorial.waveLock.sub, /Armbrüste/);
});
