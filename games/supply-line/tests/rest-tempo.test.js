// QA-Spaß 07.12. (Frostsee W8): the last airships drift ≈ 50 s with no tower in reach – the tempo button offers
// „Rest 3×“ for the rest of the wave. No new rule: idleTail() only reads the state.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createState } from '../src/sim/state.js';
import { makeBuilding } from '../src/sim/buildings.js';
import { getMap, pointOnPath } from '../src/sim/map.js';
import { idleTail, restOffer } from '../src/sim/idletail.js';
import { speedButtonsModel } from '../src/ui.js';
import { CONFIG } from '../src/config.js';
import { tr } from '../src/i18n.js';

const along = (s, d) => {
  const p = { x: 0, y: 0 };
  pointOnPath(getMap(s.mapId), d, p, 0);
  return p;
};
const wave = (mapId = 'frostsee') => {
  const s = createState(1, mapId, 'normal', 'campaign');
  s.phase = 'wave';
  s.spawnQueue = [];
  s.enemies = [];
  return s;
};
const towerOn = (s, type, d) => {
  const p = along(s, d);
  const b = makeBuilding(s, type, Math.floor(p.x), Math.floor(p.y));
  b.status = 'ok';
  s.buildings.push(b);
  return b;
};
const enemy = (s, type, d) => {
  const p = along(s, d);
  s.enemies.push({ id: 700 + s.enemies.length, type, hp: 10, x: p.x, y: p.y, route: 0, pos: d });
};

test('idle tail: all spawned, few left, no tower reaches them', () => {
  const s = wave();
  towerOn(s, 'crossbow', 40);
  enemy(s, 'airship', 5);
  assert.equal(idleTail(s), true, 'the airship is far from the only tower');
  s.spawnQueue = [{ type: 'runner' }];
  assert.equal(idleTail(s), false, 'enemies still to come');
  s.spawnQueue = [];
  enemy(s, 'runner', 40);
  assert.equal(idleTail(s), false, 'a tower reaches one of them');
  s.enemies.pop();
  for (let i = 0; i < CONFIG.restTempo.maxEnemies; i++) enemy(s, 'runner', 4);
  assert.equal(idleTail(s), false, 'more than maxEnemies left: not the tail yet');
  s.phase = 'build';
  assert.equal(idleTail(s), false);
});

test('idle tail: a tower that cannot shoot the enemy is no reason to wait', () => {
  const s = wave();
  towerOn(s, 'mortar', 10);
  enemy(s, 'flyer', 10);
  assert.equal(idleTail(s), true, 'the mortar never shoots a flyer');
  towerOn(s, 'flak', 10);
  assert.equal(idleTail(s), false, 'the flak does');
});

test('the offer waits holdSeconds, never at the fastest tempo, in pause or after it was taken', () => {
  const hold = CONFIG.restTempo.holdSeconds * 1000;
  const base = { idle: true, since: 1000, now: 1000 + hold, speed: 1, boosted: false };
  assert.equal(restOffer(base), true);
  assert.equal(restOffer({ ...base, now: 1000 + hold - 1 }), false, 'a short gap is no tail');
  assert.equal(restOffer({ ...base, speed: Math.max(...CONFIG.sim.speeds) }), false);
  assert.equal(restOffer({ ...base, speed: 0 }), false);
  assert.equal(restOffer({ ...base, boosted: true }), false);
  assert.equal(restOffer({ ...base, idle: false }), false);
});

test('the tempo button says „Rest 3×“ and the wave end gives back the tempo (DE/EN)', () => {
  const m = speedButtonsModel(1, 1, null, true);
  assert.equal(m.tempo.text, 'Rest 3×');
  assert.equal(m.tempo.rest, true);
  assert.equal(speedButtonsModel(3, 3, null, true).tempo.rest, false, 'already at 3×');
  assert.equal(speedButtonsModel(0, 1, null, true).tempo.rest, false, 'not in pause');
  assert.equal(tr('en', 'Rest {n}×'), 'Finish {n}×');
  assert.ok(tr('en', 'Kein Turm erreicht die letzten Gegner: Rest der Welle mit {n}×').startsWith('No tower'));
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /onRest\(\) \{ rest\.from = speed;/);
  assert.match(main, /if \(speed === max\) \{ speed = rest\.from; ui\.setSpeed\(speed\); \}/);
});
