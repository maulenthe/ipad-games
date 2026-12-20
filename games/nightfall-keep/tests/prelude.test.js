import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, easeLapse, step, timeLapse } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { inPrelude, stepNight } from '../src/sim/combat.js';
import { spawnDistance } from '../src/sim/map.js';
import { DT, openAll, playGame, siegeBot } from './helpers.js';

const atCamp = (s) => s.enemies.some(e => e.d >= spawnDistance(s.paths[e.pathId]));

/** The clock as the loop runs it (main.js): 60 pictures a second, the time lapse eased, whole sim steps. Returns the seconds watched. */
function watch(s, until, limit = 60) {
  let lapse = 1; let acc = 0; let seconds = 0; const flips = [];
  while (!until(s) && seconds < limit) {
    const before = lapse;
    lapse = easeLapse(lapse, timeLapse(s), 1 / 60);
    flips.push(Math.abs(lapse - before));
    acc += lapse / 60; seconds += 1 / 60;
    while (acc >= DT) { step(s, DT); acc -= DT; }
  }
  return { seconds, jump: Math.max(...flips) };
}

test('NK-115: the march to the camps runs as a time lapse – the first enemy is at its camp within 3 s, not after 12–30 s', () => {
  for (const map of ['short', 'graupass', 'ford', 'frost', 'citadel']) {
    const s = createState(1, 'normal', map);
    applyAction(s, { type: 'startNight' });
    assert.equal(inPrelude(s), true, map + ': nothing on screen at the start of the night');
    assert.equal(timeLapse(s), CONFIG.nights.approach.preludeSteps);
    const { seconds } = watch(s, atCamp);
    assert.ok(atCamp(s), map + ': an enemy reaches its camp');
    assert.ok(seconds <= 3, `${map}: ${seconds.toFixed(1)} s until the first enemy is in sight`);
    assert.ok(s.nightTime > seconds * 3, map + ': the sim ran ahead (time lapse)');
    assert.equal(inPrelude(s), false, map + ': once an enemy is at its camp, the night runs at normal speed');
    assert.equal(timeLapse(s), 1);
  }
});

test('Gesellschafter 20.12.: the clock never jumps between speeds – a whole Steinkrone night changes pace by small steps only', () => {
  const s = createState(1, 'normal', 'citadel');
  openAll(s);
  playGame(s, siegeBot, 4);
  applyAction(s, { type: 'startNight' });
  const { jump } = watch(s, (state) => state.phase !== 'night', 600);
  assert.notEqual(s.phase, 'night');
  // One sim step moves a walker the same distance whatever the clock does: the sim itself never skips.
  assert.ok(jump <= CONFIG.nights.approach.preludeSteps / 60 / CONFIG.nights.approach.fall + 1e-9, 'largest change of pace per picture: ' + jump.toFixed(2));
  assert.ok(jump < 1, 'never a whole speed step within one picture');
});

test('NK-115: the time lapse only skips waiting – a night gives the same result tick for tick', () => {
  for (const map of ['graupass', 'heath', 'citadel']) {
    const a = createState(7, 'normal', map);
    openAll(a);
    playGame(a, siegeBot, 3);
    const b = structuredClone(a);
    applyAction(a, { type: 'startNight' });
    applyAction(b, { type: 'startNight' });
    while (a.phase === 'night') step(a, DT);
    while (b.phase === 'night') stepNight(b, DT); // one tick per frame, no time lapse
    assert.equal(a.phase, b.phase, map);
    assert.equal(a.castle.hp, b.castle.hp, map + ': keep HP');
    assert.equal(a.gold, b.gold, map + ': gold');
    assert.equal(a.stats.kills, b.stats.kills, map + ': kills');
    assert.ok(CONFIG.nights.approach.preludeSteps > 1);
  }
});
