import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, makeUnit, placeAtHome } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { step, beginWave } from '../src/sim/step.js';
import { setEmitter } from '../src/sim/events.js';
import { powerOf, priceOf, respaceOrbit } from '../src/sim/shop.js';
import { recalc } from '../src/sim/mods.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { hurt, spawnAt } from '../src/sim/enemies.js';
import { dropScale, waveDef } from '../src/sim/waves.js';

const { w: W, h: H } = CONFIG.field;

function arena(types) {
  const s = createState(5);
  s.units = [];
  for (const t of types) s.units.push(makeUnit(s, t));
  respaceOrbit(s);
  recalc(s);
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
function offer(s, type) { s.shop.offers[0] = { kind: 'unit', type, price: 1, sold: false }; }

test('stars: buying a unit the player owns makes it one star stronger, up to ★★★★ – also with all slots full', () => {
  const s = createState(2);
  s.light = 500;
  s.units = [];
  for (const t of ['runner', 'orbiter', 'gunner', 'shuttle', 'tracer', 'pulsar']) s.units.push(makeUnit(s, t));
  s.shop.offers[0] = { kind: 'unit', type: 'weaver', price: 1, sold: false };
  assert.equal(applyAction(s, { type: 'buy', i: 0 }), false, 'no slot and not owned');
  const runner = s.units[0], tiers = [], prices = [];
  for (let n = 0; n < 3; n++) {
    offer(s, 'runner');
    prices.push(priceOf(s, 'runner'));
    assert.ok(applyAction(s, { type: 'buy', i: 0 }));
    tiers.push(runner.tier);
  }
  assert.deepEqual(tiers, [2, 3, 4]);
  assert.deepEqual(prices, [1, 2, 4].map(k => k * CONFIG.units.runner.price), 'one more star costs one, two, four units');
  assert.equal(s.units.length, 6);
  assert.ok(Math.abs(runner.power - CONFIG.tier.power[3]) < 1e-9);
  assert.equal(runner.paid, 3, 'every star counts for the sale');
  offer(s, 'runner');
  assert.equal(applyAction(s, { type: 'buy', i: 0 }), false, '★★★★ is the end');
  assert.ok(powerOf('runner', 2) > 2 * powerOf('runner', 1), 'a star is worth more than a second unit');
  for (const type of Object.keys(CONFIG.units)) for (let t = 1; t <= 4; t++) assert.ok(!String(powerOf(type, t)).includes('NaN'), `${type} ${t}`);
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
  assert.ok(minCore < 10 && minX < 30 && maxX > W - 30 && bounces >= 3);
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

test('the weaver crosses the core on its figure of eight; its thread cuts once per pass', () => {
  const s = arena(['weaver']);
  const u = s.units[0];
  let minCore = 1e9, maxX = 0;
  const e = addEnemy(s, 'brute', W / 2 + 90, H / 2);
  let hits = 0, last = e.hp;
  for (let i = 0; i < 900; i++) {
    step(s);
    minCore = Math.min(minCore, Math.hypot(u.x - W / 2, u.y - H / 2));
    maxX = Math.max(maxX, Math.abs(u.x - W / 2));
    if (e.hp < last) { hits++; assert.equal(last - e.hp, CONFIG.units.weaver.cut); last = e.hp; }
  }
  assert.ok(minCore < 12 && maxX > CONFIG.units.weaver.eightW - 2);
  assert.ok(hits >= 2 && hits < 30, `cuts ${hits}`);
});

test('the anchor field slows enemies inside it and no one outside', () => {
  const s = arena(['anchor']);
  const u = s.units[0];
  const inside = addEnemy(s, 'runner', u.x + 40, u.y), outside = addEnemy(s, 'runner', u.x + 400 > W ? u.x - 400 : u.x + 400, u.y);
  inside.speed = outside.speed = 30;
  const x0 = inside.x, x1 = outside.x;
  step(s);
  const keep = 1 - CONFIG.units.anchor.slow[0];
  assert.ok(Math.abs(Math.abs(inside.x - x0) - (30 / 60) * keep) < 1e-6);
  assert.ok(Math.abs(Math.abs(outside.x - x1) - 30 / 60) < 1e-6);
});

test('the Teiler breaks into two halves that walk on', () => {
  const s = arena([]);
  const e = addEnemy(s, 'divider', 200, 200);
  e.dx = 1; e.dy = 0;
  hurt(s, e, 1e6, 0);
  const halves = s.rt.enemies.filter(x => x.alive && x.type === 'half');
  assert.equal(halves.length, 2);
  assert.equal(s.rt.alive, 2);
  assert.ok(Math.abs(halves[0].y - halves[1].y) > 10, 'side by side');
});

test('the Schildträger shrugs off a blow from the front and takes one from behind', () => {
  const s = arena([]);
  const e = addEnemy(s, 'shield', 200, H / 2, 1000);
  e.dx = 1; e.dy = 0; // walks east
  hurt(s, e, 100, Math.PI); // the blow travels west: head-on
  assert.ok(Math.abs(e.hp - (1000 - 100 * (1 - CONFIG.enemies.shield.shield))) < 1e-9);
  hurt(s, e, 100, 0);       // the blow travels east: from behind
  assert.ok(Math.abs(e.hp - (1000 - 100 * (1 - CONFIG.enemies.shield.shield) - 100)) < 1e-9);
});

test('the Rammbock charges from frame to frame, strikes the core once per pass and calls a swarm at every stop', () => {
  const s = arena([]);
  s.wave = 10;
  const boss = spawnAt(s, 'ram', 0, H / 2, 3);
  boss.charges = 9; // late charges aim straight through the core
  let stops = 0;
  setEmitter((kind) => { if (kind === 'bossStop') stops++; });
  for (let i = 0; i < 60 * 18 && stops < 2; i++) step(s);
  setEmitter(null);
  assert.equal(stops, 2);
  assert.equal(CONFIG.core.hp - s.core.hp >= 2 * CONFIG.enemies.ram.hit, true, 'one strike per pass (plus the swarm)');
  assert.ok(s.rt.enemies.some(x => x.alive && x.type === 'swarm') || s.core.hp < CONFIG.core.hp - 2 * CONFIG.enemies.ram.hit);
  assert.ok(boss.alive && boss.x >= boss.r - 1e-6 && boss.x <= W - boss.r + 1e-6);
});

test('light is scarce: big waves drop less per enemy, small waves drop in full', () => {
  assert.ok(dropScale(1) < 1 && dropScale(1) > 0.7, 'wave 1 brings many weak enemies for about the same light');
  const b = CONFIG.economy.budget;
  for (const wave of [12, 16, 19]) { // wave 20 is the boss and a few guards (v0.15): it drops what it has
    const def = waveDef(wave);
    assert.ok(dropScale(wave) < 1, `wave ${wave}`);
    assert.ok(Object.keys(def.mix).length >= 3);
    assert.ok(dropScale(wave) * 1000 > 1 && b.base + b.perWave * wave > 0);
  }
});

test('tier IV: the orbiter gets a twin on the far side of the ring', () => {
  const s = arena(['orbiter']);
  const u = s.units[0];
  u.copies = 8; u.tier = 4; recalc(s);
  const far = addEnemy(s, 'brute', W - u.x, H - u.y, 1000);
  step(s);
  assert.equal(far.hp, 1000 - CONFIG.units.orbiter.ram * CONFIG.tier.power[3]);
});
