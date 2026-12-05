// QA-Spaß 05.12. (Leviathan walked 3.5 min alone over an open loop): the boss row says what the boss costs, when it
// arrives, and turns red once no tower reaches the rest of its way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { getMap, pointOnPath, routeLen } from '../src/sim/map.js';
import { bossRun, bossBar } from '../src/boss.js';

const setup = () => {
  const s = createState(1, 'kohlental', 'normal', 'classic');
  s.gold = 10000;
  spawnEnemy(s, 'leviathan', 1, 0);
  return s;
};

test('a boss on an empty map: costs its lives, arrives at its own speed, nothing covers its way', () => {
  const s = setup();
  const e = s.enemies[0];
  const run = bossRun(s, e);
  const d = CONFIG.enemies.leviathan;
  assert.equal(run.leak, d.leak);
  assert.ok(Math.abs(run.eta - routeLen(getMap(s.mapId), 0) / d.speed) < 1e-6);
  assert.equal(run.open, true);
});

test('a tower near the way covers it; once the boss is past its last reach, the row turns red', () => {
  const s = setup();
  const e = s.enemies[0];
  const map = getMap(s.mapId);
  const len = routeLen(map, 0);
  // a crossbow next to the HQ (inside the network); find the last point of the way it reaches
  assert.ok(applyAction(s, { type: 'build', building: 'crossbow', col: 10, row: 10 }).ok);
  const b = s.buildings.at(-1);
  const p = { x: 0, y: 0 };
  let last = -1;
  for (let d = 0; d <= len; d += 0.25) {
    pointOnPath(map, d, p);
    if (Math.hypot(p.x - (b.col + 0.5), p.y - (b.row + 0.5)) <= 3) last = d;
  }
  assert.ok(last > 0, 'the crossbow reaches the way');
  assert.equal(bossRun(s, e).open, false, 'the tower still lies ahead');
  e.pos = last - 1;
  assert.equal(bossRun(s, e).open, false);
  e.pos = Math.min(len, last + 3);
  assert.equal(bossRun(s, e).open, true, 'the last tower is behind');
});

test('the boss bar row carries the run data', () => {
  const s = setup();
  const { list } = bossBar(s, new Set());
  assert.equal(list.length, 1);
  assert.equal(list[0].leak, CONFIG.enemies.leviathan.leak);
  assert.ok(list[0].eta > 0);
  assert.equal(list[0].open, true);
});
