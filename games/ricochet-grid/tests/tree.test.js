// Skill tree, Leitstand (placing units by hand), mirror walls and the inner ring.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, makeUnit, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { step, beginWave } from '../src/sim/step.js';
import { setEmitter } from '../src/sim/events.js';
import { recalc, interestCap, interestPer, placeable } from '../src/sim/mods.js';
import { rerollCost, priceOf, offerCount, respaceOrbit } from '../src/sim/shop.js';
import { nodeCost, nodeOpen, nodeLevel, canUpgrade } from '../src/sim/tree.js';
import { spawnAt } from '../src/sim/enemies.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { previewPath, path } from '../src/render.js';

const { w: W, h: H } = CONFIG.field;
const T = CONFIG.tree;

function shop(types = ['runner']) {
  const s = createState(6);
  s.units = [];
  for (const t of types) s.units.push(makeUnit(s, t));
  respaceOrbit(s);
  s.light = 2000;
  recalc(s);
  return s;
}
const buy = (s, ...ids) => { for (const id of ids) assert.ok(applyAction(s, { type: 'tree', id }), id); };

test('the tree has three branches of eight nodes; a node opens when its parent has a level; prices rise', () => {
  assert.equal(Object.keys(T.branches).length, 3);
  const ids = new Set();
  for (const b of Object.values(T.branches)) { assert.equal(b.nodes.length, 8); for (const n of b.nodes) ids.add(n.id); }
  assert.equal(ids.size, 24);
  const s = shop();
  assert.equal(nodeOpen(s, 'tempo'), true);
  assert.equal(nodeOpen(s, 'leit'), false);
  assert.equal(applyAction(s, { type: 'tree', id: 'leit' }), false, 'locked');
  const c1 = nodeCost(s, 'tempo');
  buy(s, 'tempo');
  assert.equal(s.light, 2000 - c1);
  assert.ok(nodeCost(s, 'tempo') > c1, 'the next level costs more');
  assert.equal(nodeOpen(s, 'leit'), true);
  buy(s, 'tempo', 'tempo');
  assert.equal(nodeCost(s, 'tempo'), -1);
  assert.equal(applyAction(s, { type: 'tree', id: 'tempo' }), false, 'three levels are the end');
  s.light = 0;
  assert.equal(canUpgrade(s, 'leit'), false, 'no light, no level');
});

test('tree levels change the numbers: speed, damage, core, interest, shop', () => {
  const s = shop(['runner']);
  const u = s.units[0], speed = u.spd, power = u.power, hp = s.core.maxHp;
  buy(s, 'tempo', 'schaden', 'huelle');
  assert.ok(Math.abs(u.spd - speed * 1.04) < 1e-9);
  assert.ok(Math.abs(u.power - power * 1.05) < 1e-9);
  assert.equal(s.core.maxHp, hp + T.branches.kraft.nodes[2].step);
  buy(s, 'deckel', 'satz', 'rabatt', 'wurf');
  assert.equal(interestCap(s), CONFIG.economy.interestCap + 2);
  assert.equal(interestPer(s), CONFIG.economy.interestPer - 1);
  assert.equal(priceOf(s, 'orbiter'), Math.round(CONFIG.units.orbiter.price * 0.96));
  assert.equal(rerollCost(s), CONFIG.shop.rerollBase - 1);
  buy(s, 'einsatz', 'lese', 'fuenf');
  assert.equal(offerCount(s), CONFIG.shop.offers + 1);
  applyAction(s, { type: 'reroll' });
  assert.equal(s.shop.offers.length, 5);
  assert.equal(nodeCost(s, 'fuenf'), -1, 'one level only');
});

test('Leitstand: two units per level may be moved by hand; every unit can be aimed without it', () => {
  const s = shop(['runner', 'gunner', 'tracer']);
  const [a, b, c] = s.units;
  const home = [a.hx, a.hy];
  assert.ok(applyAction(s, { type: 'place', id: a.id, x: 300, y: 200, a: 1 }), 'aiming is free from the start');
  assert.deepEqual([a.hx, a.hy, a.ha], [...home, 1], 'without the Leitstand the start point stays');
  assert.equal(applyAction(s, { type: 'place', id: a.id, x: 300, y: 200 }), false, 'a point alone moves nothing yet');
  buy(s, 'tempo', 'leit');
  assert.equal(placeable(s), 2);
  assert.ok(applyAction(s, { type: 'place', id: a.id, x: 300, y: 200, a: 1 }));
  assert.deepEqual([a.hx, a.hy, a.ha, a.x, a.y], [300, 200, 1, 300, 200]);
  assert.ok(applyAction(s, { type: 'place', id: b.id, a: 2 }), 'direction only');
  assert.equal(b.ha, 2);
  assert.equal(applyAction(s, { type: 'place', id: c.id, x: 300, y: 200 }), false, 'the third unit needs level 2');
  assert.ok(applyAction(s, { type: 'place', id: c.id, a: 0.7 }) && c.ha === 0.7, 'but it can be aimed');
  // The start stays in the upper part of the field (the dock covers the rest) and inside the frame.
  applyAction(s, { type: 'place', id: a.id, x: -50, y: 5000 });
  assert.ok(a.hx >= 0 && a.hy <= H * CONFIG.homeArea.bottom);
  // The wave starts from the chosen place in the chosen direction.
  applyAction(s, { type: 'place', id: a.id, x: 300, y: 200, a: 0 });
  beginWave(s);
  step(s);
  assert.ok(a.x > 300 && Math.abs(a.y - 200) < 1e-9);
});

test('Leitstand on ring and axis: the unit turns towards the point, a ring keeps its spacing', () => {
  const s = shop(['orbiter', 'shuttle']);
  buy(s, 'tempo', 'leit');
  const [o, sh] = s.units;
  assert.ok(applyAction(s, { type: 'place', id: o.id, x: W / 2, y: H / 2 - 300 }));
  assert.ok(Math.abs(o.x - W / 2) < 1e-6 && o.y < H / 2, 'on top of the ring');
  assert.ok(applyAction(s, { type: 'place', id: sh.id, x: W / 2 + 100, y: H / 2 + 100 }));
  assert.ok(Math.abs(sh.ha - Math.PI / 4) < 1e-9, 'the axis runs through the point');
});

test('mirror walls: a tree level gives a wall; units bounce off it, the preview shows it, enemies walk around', () => {
  const s = shop(['runner']);
  buy(s, 'tempo', 'leit', 'bande');
  assert.equal(s.bands.length, 1);
  const u = s.units[0];
  // A wall across the way of the runner, the runner heads east towards it.
  assert.ok(applyAction(s, { type: 'place', id: u.id, x: 200, y: 300, a: 0 }));
  assert.ok(applyAction(s, { type: 'band', i: 0, x: 500, y: 300, a: 6 })); // 6 steps = 90°: upright
  assert.equal(s.bands[0].a, 6);
  const n = previewPath(u, s);
  assert.ok(n >= 3 && Math.abs(path[2] - 500) < 1 && Math.abs(path[3] - 300) < 1, `preview bounces at the wall (${path[2]}/${path[3]})`);
  beginWave(s);
  s.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }];
  let where = null;
  let wave = null;
  setEmitter((kind, x, y, side, n) => { if (kind === 'bounce' && !where) where = { x, y, side }; if (kind === 'wall' && !wave) wave = { x, side, n }; });
  for (let i = 0; i < 60 && !where; i++) step(s);
  setEmitter(null);
  assert.ok(where && where.side === 4 && Math.abs(where.x - 500) < 1);
  assert.deepEqual(wave, { x: where.x, side: 4, n: 0 }, 'the effect layer learns which wall was hit');
  assert.ok(u.vx < 0, 'it flies back');
  // An enemy on the far side walks around the wall and still reaches the core.
  const b = s.bands[0];
  applyAction(s, { type: 'band', i: 0 }); // (no change in a wave)
  b.x = 300; b.y = H / 2; b.a = 6;
  const e = spawnAt(s, 'runner', 60, H / 2 + 10, 3);
  let crossed = false, maxOff = 0;
  for (let i = 0; i < 60 * 60 && e.alive; i++) {
    const before = e.x;
    step(s);
    // It never passes through the wall segment.
    if (before < 300 && e.x >= 300 && Math.abs(e.y - H / 2) < CONFIG.band.len / 2 - 2) crossed = true;
    maxOff = Math.max(maxOff, Math.abs(e.y - H / 2));
  }
  assert.equal(crossed, false);
  assert.ok(maxOff > CONFIG.band.len / 2 - 5, 'it went around an end');
  assert.equal(e.alive, false, 'and arrived (or died on the way)');
});

test('a wall keeps its distance to the core; a ring of walls cannot hold enemies forever', () => {
  const s = shop([]);
  buy(s, 'tempo', 'leit', 'bande', 'bande', 'bande');
  assert.equal(s.bands.length, 3);
  applyAction(s, { type: 'band', i: 0, x: W / 2 + 5, y: H / 2 });
  assert.ok(Math.hypot(s.bands[0].x - W / 2, s.bands[0].y - H / 2) >= CONFIG.band.coreGap - 1e-6);
  // A pocket: the enemy slides, then breaks through after a few seconds.
  beginWave(s);
  s.rt.spawns = [];
  s.bands[0] = { x: 300, y: H / 2, a: 6 };
  const e = spawnAt(s, 'brute', 250, H / 2, 3);
  e.stuck = CONFIG.band.stuck - 0.05;
  for (let i = 0; i < 60 * 80 && s.phase === 'wave'; i++) step(s);
  assert.notEqual(s.phase, 'wave', 'the wave ends');
});

test('Innenring: bouncers turn back at the ring around the core, from outside and from inside', () => {
  const s = shop(['runner', 'gunner']);
  buy(s, 'tempo', 'leit', 'bande', 'ring');
  assert.equal(nodeLevel(s, 'ring'), 1);
  const [out, inn] = s.units;
  applyAction(s, { type: 'place', id: out.id, x: 200, y: H / 2 - 20, a: 0 });   // heads for the core from outside
  applyAction(s, { type: 'place', id: inn.id, x: W / 2 + 40, y: H / 2 - 30, a: 0.4 }); // starts inside the ring
  s.bands.length = 0;
  beginWave(s);
  s.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }];
  for (let i = 0; i < 1500; i++) {
    step(s);
    assert.ok(Math.hypot(out.x - W / 2, out.y - H / 2) >= CONFIG.innerRing - 12, 'stays outside');
    assert.ok(Math.hypot(inn.x - W / 2, inn.y - H / 2) <= CONFIG.innerRing + 12, 'stays inside');
  }
});

test('Zielsuche: a bouncer turns a little towards an enemy in reach', () => {
  const s = shop(['runner']);
  buy(s, 'tempo', 'sog', 'umlauf', 'suche');
  const u = s.units[0];
  beginWave(s);
  s.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }];
  const fwd = Math.atan2(u.vy, u.vx);
  const e = spawnAt(s, 'brute', u.x + Math.cos(fwd) * 100 + Math.cos(fwd + 1.57) * 60, u.y + Math.sin(fwd) * 100 + Math.sin(fwd + 1.57) * 60, 0);
  e.speed = 0;
  step(s);
  let turned = Math.atan2(u.vy, u.vx) - fwd;
  turned = Math.atan2(Math.sin(turned), Math.cos(turned));
  assert.ok(turned > 0 && turned <= T.branches.bahn.nodes[7].step / 60 + 1e-9);
});

test('a save from before the tree (v3) loads; a save with tree and walls comes back the same', () => {
  const s = shop(['runner']);
  buy(s, 'tempo', 'leit', 'bande');
  applyAction(s, { type: 'band', i: 0, x: 400, y: 200, a: 4 });
  const back = deserialize(serialize(s));
  assert.deepEqual(back.tree, s.tree);
  assert.deepEqual(back.bands, s.bands);
  assert.equal(placeable(back), 2);
  const old = JSON.parse(serialize(createState(4)));
  old.saveVersion = 3; delete old.tree; delete old.bands;
  const up = deserialize(JSON.stringify(old));
  assert.deepEqual(up.tree, {});
  assert.deepEqual(up.bands, []);
});

test('aiming turns the figure of eight of a weaver; the unit starts under the finger, the thread still cuts', () => {
  const s = shop(['weaver']);
  const [u] = s.units;
  assert.equal(u.ha, 0, 'a new eight lies west–east');
  assert.ok(applyAction(s, { type: 'place', id: u.id, x: W / 2, y: H / 2 - 200 }));
  assert.ok(Math.abs(u.x - W / 2) < 1e-6 && Math.abs(u.y - (H / 2 - CONFIG.units.weaver.eightW)) < 1e-6, 'the start of the eight points north');
  // The whole wave runs on the turned eight: far north and south, close to the west–east axis, through the core.
  applyAction(s, { type: 'startWave' });
  s.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }]; // nobody comes: the wave keeps running
  let minY = H, maxY = 0, maxDx = 0, minCore = 1e9;
  for (let i = 0; i < 60 * 8 && s.phase === 'wave'; i++) {
    step(s);
    minY = Math.min(minY, u.y); maxY = Math.max(maxY, u.y); maxDx = Math.max(maxDx, Math.abs(u.x - W / 2));
    minCore = Math.min(minCore, Math.hypot(u.x - W / 2, u.y - H / 2));
  }
  assert.ok(minY < H / 2 - CONFIG.units.weaver.eightW + 2 && maxY > H / 2 + CONFIG.units.weaver.eightW - 2, 'full height');
  assert.ok(maxDx <= CONFIG.units.weaver.eightH + 1e-6 && minCore < 12, 'narrow, through the core');
});

test('a save of v6 keeps the west–east eight of its weavers', () => {
  const s = shop(['weaver', 'runner']);
  const old = JSON.parse(serialize(s));
  old.saveVersion = 6; old.units[0].ha = 2.5; old.units[1].ha = 1.25;
  const up = deserialize(JSON.stringify(old));
  assert.equal(up.saveVersion, SAVE_VERSION);
  assert.equal(up.units[0].ha, 0);
  assert.equal(up.units[1].ha, 1.25, 'other units keep their direction');
  assert.ok(Math.abs(up.units[0].x - (W / 2 + CONFIG.units.weaver.eightW)) < 1e-6);
});
