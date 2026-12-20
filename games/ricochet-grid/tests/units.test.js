import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, makeUnit, placeAtHome } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { step, beginWave } from '../src/sim/step.js';
import { setEmitter } from '../src/sim/events.js';
import { mergeResult, powerOf, respaceOrbit } from '../src/sim/shop.js';

const { w: W, h: H } = CONFIG.field;

function arena(types) {
  const s = createState(5);
  s.units = [];
  for (const t of types) s.units.push(makeUnit(s, t));
  respaceOrbit(s);
  beginWave(s);
  s.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }];
  return s;
}
function addEnemy(s, type, x, y, hp) {
  const e = s.rt.enemies[s.rt.top++];
  const def = CONFIG.enemies[type];
  Object.assign(e, { alive: true, type, x, y, px: x, py: y, hp: hp ?? def.hp, maxHp: hp ?? def.hp, speed: 0, r: def.r, edge: 3, flash: 0, dx: 1, dy: 0 });
  e.hitAt.fill(-9999);
  s.rt.alive++;
  return e;
}
/** Puts the offer `type` on the table at slot 0 for a price of 1. */
function offer(s, type) { s.shop.offers[0] = { type, price: 1, sold: false }; }

test('two equal units merge to the next tier, even with all slots full', () => {
  const s = createState(2);
  s.light = 100;
  s.units = ['runner', 'orbiter', 'gunner', 'shuttle', 'tracer', 'pulsar'].map(t => makeUnit(s, t));
  offer(s, 'splitter');
  assert.equal(applyAction(s, { type: 'buy', i: 0 }), false, 'no slot, no twin');
  offer(s, 'runner');
  assert.equal(mergeResult(s, 'runner'), 2);
  assert.ok(applyAction(s, { type: 'buy', i: 0 }));
  assert.equal(s.units.length, 6);
  const runner = s.units.find(u => u.type === 'runner');
  assert.equal(runner.tier, 2);
  assert.equal(runner.power, CONFIG.tier.power[1]);
  assert.ok(powerOf('runner', 2) > 2 * powerOf('runner', 1), 'a merge is worth more than two singles');
});

test('a merge chains: I + I next to a waiting II gives III', () => {
  const s = createState(2);
  s.light = 100;
  s.units = [makeUnit(s, 'orbiter'), makeUnit(s, 'orbiter')];
  s.units[0].tier = 2;
  offer(s, 'orbiter');
  assert.equal(mergeResult(s, 'orbiter'), 3);
  applyAction(s, { type: 'buy', i: 0 });
  assert.equal(s.units.length, 1);
  assert.equal(s.units[0].tier, 3);
  offer(s, 'orbiter');
  applyAction(s, { type: 'buy', i: 0 });
  assert.deepEqual(s.units.map(u => u.tier).sort(), [1, 3], 'a tier III does not merge with a tier I');
});

test('tier IV is the end', () => {
  const s = createState(2);
  s.light = 100;
  s.units = [makeUnit(s, 'runner'), makeUnit(s, 'runner')];
  s.units[0].tier = 4; s.units[1].tier = 3;
  for (const t of [1, 2]) { const u = makeUnit(s, 'runner'); u.tier = t; s.units.push(u); }
  offer(s, 'runner');
  applyAction(s, { type: 'buy', i: 0 });
  assert.deepEqual(s.units.map(u => u.tier).sort(), [4, 4]);
});

test('the shuttle runs through the core from frame to frame; the first runs west–east, the second north–south', () => {
  const s = arena(['shuttle', 'shuttle']);
  const [a, b] = s.units;
  assert.ok(Math.abs(Math.cos(a.ha)) > 0.99 && Math.abs(Math.sin(b.ha)) > 0.99);
  let minCore = 1e9, minX = 1e9, maxX = -1e9, bounces = 0;
  setEmitter((kind, x, y, side, slot) => { if (kind === 'bounce' && slot === 0) { bounces++; assert.ok(side === 1 || side === 3); } });
  for (let i = 0; i < 400; i++) {
    step(s);
    minCore = Math.min(minCore, Math.hypot(a.x - W / 2, a.y - H / 2));
    minX = Math.min(minX, a.x); maxX = Math.max(maxX, a.x);
  }
  setEmitter(null);
  assert.ok(minCore < 10 && minX < 20 && maxX > W - 20 && bounces >= 3);
});

test('a wall of light burns an enemy that stands in it, and fades', () => {
  const s = arena(['tracer']);
  const u = s.units[0];
  // The enemy waits a little ahead on the path.
  const e = addEnemy(s, 'brute', u.x + u.vx * 0.3, u.y + u.vy * 0.3, 1000);
  for (let i = 0; i < 60; i++) step(s);
  const afterPass = e.hp;
  assert.ok(afterPass < 1000, 'burnt while the wall stands');
  for (let i = 0; i < CONFIG.units.tracer.wallLife * 60 + 30; i++) step(s);
  const faded = e.hp;
  for (let i = 0; i < 60; i++) step(s);
  // The tracer may come back; without a new wall on the enemy nothing burns any more.
  const near = s.rt.walls.some(wl => wl.until > s.rt.waveTick && Math.hypot((wl.x1 + wl.x2) / 2 - e.x, (wl.y1 + wl.y2) / 2 - e.y) < 60);
  if (!near) assert.equal(e.hp, faded);
  assert.ok(faded <= afterPass);
});

test('the splitter throws its fan into the field at every bounce', () => {
  const s = arena(['splitter']);
  let shots = 0;
  setEmitter((kind) => { if (kind === 'bounce' && !shots) shots = s.rt.shots.filter(x => x.alive).length; });
  for (let i = 0; i < 600 && !shots; i++) step(s);
  setEmitter(null);
  assert.equal(shots, CONFIG.units.splitter.fan);
  for (const sh of s.rt.shots.filter(x => x.alive)) assert.ok(sh.x >= 0 && sh.x <= W && sh.y >= 0 && sh.y <= H);
});

test('the pulsar waits for an enemy, then its shock wave hits everything around it', () => {
  const s = arena(['pulsar']);
  const u = s.units[0];
  for (let i = 0; i < 200; i++) step(s);
  const a = addEnemy(s, 'brute', u.x + 30, u.y), b = addEnemy(s, 'brute', u.x - 40, u.y + 20);
  const far = addEnemy(s, 'brute', W / 2, H / 2 + 5);
  far.speed = 0;
  step(s);
  const dmg = CONFIG.units.pulsar.pulse;
  assert.equal(a.hp, CONFIG.enemies.brute.hp - dmg);
  assert.equal(b.hp, CONFIG.enemies.brute.hp - dmg);
  assert.equal(far.hp, CONFIG.enemies.brute.hp);
});

test('units on the same ring keep even distance, rings do not disturb each other', () => {
  const s = arena(['orbiter', 'pulsar', 'orbiter', 'orbiter']);
  const ring = s.units.filter(u => u.type === 'orbiter').map(u => u.ha);
  assert.ok(Math.abs((ring[1] - ring[0]) - (Math.PI * 2) / 3) < 1e-9 && Math.abs((ring[2] - ring[1]) - (Math.PI * 2) / 3) < 1e-9);
  placeAtHome(s.units[1]);
  assert.ok(Math.abs(Math.hypot(s.units[1].x - W / 2, s.units[1].y - H / 2) - CONFIG.units.pulsar.orbit) < 1e-6);
});
