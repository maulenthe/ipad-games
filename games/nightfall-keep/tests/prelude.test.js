import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { inPrelude, stepNight } from '../src/sim/combat.js';
import { spawnDistance } from '../src/sim/map.js';
import { DT, openAll, playGame, siegeBot } from './helpers.js';

const atCamp = (s) => s.enemies.some(e => e.d >= spawnDistance(s.paths[e.pathId]));

test('NK-115: the march to the camps runs as a time lapse – the first enemy is at its camp within 3 s, not after 12–30 s', () => {
  for (const map of ['short', 'graupass', 'ford', 'frost', 'citadel']) {
    const s = createState(1, 'normal', map);
    applyAction(s, { type: 'startNight' });
    assert.equal(inPrelude(s), true, map + ': nothing on screen at the start of the night');
    let frames = 0;
    while (!atCamp(s) && frames < 60 / DT) { step(s, DT); frames++; }
    assert.ok(atCamp(s), map + ': an enemy reaches its camp');
    assert.ok(frames * DT <= 3, `${map}: ${(frames * DT).toFixed(1)} s until the first enemy is in sight`);
    assert.ok(s.nightTime > frames * DT * 3, map + ': the sim ran ahead (time lapse)');
    assert.equal(inPrelude(s), false, map + ': once an enemy is at its camp, the night runs at normal speed');
  }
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
