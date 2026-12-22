// v0.12: one way to grow – the shop (units with stars, twelve boosts) and one tree paid with points. Light in the background.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, makeUnit, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { step, beginWave, levelCost } from '../src/sim/step.js';
import { setEmitter } from '../src/sim/events.js';
import { respaceOrbit, rollShop, canBuy } from '../src/sim/shop.js';
import { recalc, interestCap } from '../src/sim/mods.js';
import { nodeOpen, canTake } from '../src/sim/tree.js';
import { spawnAt } from '../src/sim/enemies.js';
import { serialize, deserialize } from '../src/sim/save-format.js';

const { w: W, h: H } = CONFIG.field, CX = W / 2, CY = H / 2, HZ = CONFIG.tickRate, M = CONFIG.modules;
const NODES = Object.values(CONFIG.tree).flatMap(b => b.nodes);

function shop(types = ['runner']) {
  const s = createState(8);
  s.units = [];
  for (const t of types) s.units.push(makeUnit(s, t));
  respaceOrbit(s);
  s.light = 500;
  recalc(s);
  return s;
}
function give(s, id) {
  s.shop.offers[0] = { kind: 'mod', type: id, price: M[id].price, sold: false };
  assert.ok(applyAction(s, { type: 'buy', i: 0 }), id);
}
function arena(s) {
  beginWave(s);
  s.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }];
  return s;
}
function finish(s) {
  s.rt.spawns = [];
  for (const e of s.rt.enemies) e.alive = false;
  s.rt.alive = 0;
  step(s);
}

test('plain words: eight unit types and twelve boosts, each with one short sentence; no jargon anywhere', () => {
  assert.equal(Object.keys(CONFIG.units).length, 8);
  assert.equal(Object.keys(M).length, 12);
  const keys = new Set(['dmg@bounce', 'speed@bounce', 'speed@orbit', 'bounceShock', 'burn', 'shot', 'rate', 'coreHp', 'shield', 'thorns', 'collect', 'revive']);
  for (const [id, m] of Object.entries(M)) {
    assert.ok(m.text.split(' ').length <= 6 && m.name.length <= 14, id);
    for (const key of Object.keys(m.fx)) assert.ok(keys.has(key), `${id}: ${key}`);
  }
  for (const u of Object.values(CONFIG.units)) for (const t of [u.text, u.special, u.how]) assert.ok(t.split(' ').length <= 6, t);
  const words = JSON.stringify([CONFIG.units, M, CONFIG.tree, CONFIG.cores, CONFIG.danger, CONFIG.guide, CONFIG.advice]);
  for (const bad of ['erschmel', 'Zinslast', 'Deckel', 'Teuerung', 'Modul', 'Integrität', 'Schnipp', 'Fokus', 'Set ']) assert.ok(!words.includes(bad), bad);
});

test('the shop deals units and boosts; a boost only once when it says so, the last light only from wave 8', () => {
  const s = createState(3);
  s.wave = 6;
  const seen = new Set();
  for (let i = 0; i < 400; i++) { rollShop(s); for (const o of s.shop.offers) seen.add(o.type); }
  assert.ok(!seen.has('lastlight'), 'not before wave 8');
  s.wave = 8;
  for (let i = 0; i < 400; i++) { rollShop(s); for (const o of s.shop.offers) seen.add(o.type); }
  for (const id of [...Object.keys(CONFIG.units), ...Object.keys(M)]) assert.ok(seen.has(id), id);
  s.modules.push({ id: 'plate' });
  for (let i = 0; i < 300; i++) { rollShop(s); assert.ok(s.shop.offers.every(o => o.type !== 'plate')); }
  // A boost needs no slot, a unit offer shows the price of its next star.
  const t = shop(['runner', 'orbiter', 'gunner', 'shuttle', 'tracer', 'pulsar']);
  t.shop.offers[0] = { kind: 'mod', type: 'force', price: 1, sold: false };
  assert.ok(canBuy(t, 0));
  t.wave = 1; t.shop.rerolls = 0; rollShop(t);
  const runner = t.shop.offers.find(o => o.type === 'runner');
  assert.equal(runner.price, CONFIG.units.runner.price, 'one more star of a ★ unit costs one unit');
});

test('boosts change numbers: Wucht and Federn for bouncers, Schwung for circles, Panzer at once, the Schild takes hits', () => {
  const s = shop(['runner', 'orbiter']);
  give(s, 'force'); give(s, 'spring'); give(s, 'swing');
  const [r, o] = s.units;
  assert.ok(Math.abs(r.power - 1.25) < 1e-9 && Math.abs(r.spd - CONFIG.units.runner.speed * 1.2) < 1e-9);
  assert.ok(Math.abs(o.power - 1) < 1e-9 && Math.abs(o.spd - CONFIG.units.orbiter.speed * 1.3) < 1e-9);
  give(s, 'plate');
  assert.equal(s.core.maxHp, CONFIG.core.hp + M.plate.fx.coreHp);
  assert.equal(s.core.hp, s.core.maxHp);
  give(s, 'guard');
  s.units = []; recalc(s);
  arena(s);
  s.wave = 7;
  const hp = s.core.hp;
  for (let k = 0; k < 3; k++) spawnAt(s, 'runner', CX - 45, CY + k, 3);
  for (let i = 0; i < 40; i++) step(s);
  assert.equal(s.core.hp, hp - CONFIG.enemies.runner.hit, 'two of three hits are blocked');
});

test('Dornen answer a hit on the core, Prallwelle answers a bounce', () => {
  const s = shop(['runner']);
  give(s, 'thorns'); give(s, 'shock');
  arena(s);
  const near = spawnAt(s, 'brute', CX + 100, CY, 1);
  near.speed = 0;
  spawnAt(s, 'runner', CX - 45, CY, 3);
  for (let i = 0; i < 30; i++) step(s);
  assert.equal(near.hp, near.maxHp - M.thorns.fx.thorns);
  let shock = 0;
  setEmitter((kind, x, y, a) => { if (kind === 'pulse' && a === CONFIG.bounce.shockRadius) shock++; });
  for (let i = 0; i < 600 && !shock; i++) step(s);
  setEmitter(null);
  assert.ok(shock > 0, 'a bounce sends a shock wave');
});

test('Letztes Licht: once the core does not fall – it strikes back; the second time it falls', () => {
  const s = shop([]);
  give(s, 'lastlight');
  arena(s);
  s.core.hp = 3;
  const near = spawnAt(s, 'brute', CX + 120, CY, 1); near.speed = 0;
  const a = spawnAt(s, 'brute', CX + 20, CY, 1);
  for (let i = 0; i < HZ && a.alive; i++) step(s);
  assert.equal(s.phase, 'wave');
  assert.equal(s.revived, true);
  assert.ok(!near.alive, 'enemies close to the core fall');
  s.core.hp = 3;
  const b = spawnAt(s, 'brute', CX + 20, CY, 1);
  for (let i = 0; i < HZ && b.alive; i++) step(s);
  assert.equal(s.phase, 'lost');
});

test('the tree: three branches of four nodes, one sentence with a number each; points come from collected light', () => {
  assert.equal(Object.keys(CONFIG.tree).length, 3);
  for (const b of Object.values(CONFIG.tree)) assert.equal(b.nodes.length, 4);
  for (const n of NODES) assert.ok(/\d/.test(n.text) && n.text.split(' ').length <= 6, n.text);
  const s = shop();
  assert.equal(s.points, 0);
  assert.equal(applyAction(s, { type: 'tree', id: 'schaden' }), false, 'no point');
  // Collected light is experience: crossing a level gives one point at the end of the wave.
  arena(s);
  s.xp = levelCost(1) + levelCost(2) - 1;
  finish(s);
  assert.equal(s.phase, 'shop');
  assert.equal(s.points, 1);
  assert.equal(s.last.points, 1, 'the workshop tells the player');
  assert.equal(s.xp, levelCost(2) - 1);
  // A branch opens top to bottom.
  assert.ok(nodeOpen(s, 'schaden') && !nodeOpen(s, 'takt'));
  assert.equal(applyAction(s, { type: 'tree', id: 'takt' }), false, 'not before the node above it');
  assert.ok(applyAction(s, { type: 'tree', id: 'schaden' }));
  assert.equal(s.points, 0);
  assert.ok(Math.abs(s.units[0].power - 1.1) < 1e-9, '+10 % damage');
  assert.equal(canTake(s, 'schaden'), false, 'one point per node');
  s.points = 12;
  for (const n of NODES) applyAction(s, { type: 'tree', id: n.id });
  assert.equal(Object.keys(s.tree).length, 12);
  assert.equal(s.points, 1);
  assert.equal(interestCap(s), CONFIG.economy.interestCap + 5, 'Zinsen bis 10 statt 5');
  assert.equal(s.core.maxHp, CONFIG.core.hp + 15);
  // The tree comes back from a save.
  assert.deepEqual(deserialize(serialize(s)).tree, s.tree);
});

test('light: saved light pays interest at the end of a wave (capped), the tree node "Sold" pays a fixed amount', () => {
  const s = shop();
  s.light = 37;
  arena(s);
  finish(s);
  assert.equal(s.last.interest, 3);
  assert.equal(s.light, 40);
  s.light = 200; s.points = 2; s.tree = { huelle: 1 }; recalc(s);
  assert.ok(applyAction(s, { type: 'tree', id: 'sold' }));
  arena(s);
  finish(s);
  assert.equal(s.last.interest, CONFIG.economy.interestCap);
  assert.equal(s.last.extra, 2);
  assert.equal(s.light, 200 + CONFIG.economy.interestCap + 2);
});

test('the tree speeds up steering and the core pulse', () => {
  const s = shop();
  s.points = 4;
  for (const id of ['tempo', 'sog', 'lenken', 'puls']) assert.ok(applyAction(s, { type: 'tree', id }));
  arena(s);
  s.rt.focus = 0;
  for (let i = 0; i < HZ; i++) step(s);
  assert.ok(Math.abs(s.rt.focus - CONFIG.focus.perSecond * 1.5) < 1e-6);
  assert.ok(applyAction(s, { type: 'pulse' }));
  assert.equal(s.rt.pulseCd, Math.round(CONFIG.pulse.cooldown / 1.3 * HZ));
});

test('a save of version 8 loads: removed units and boosts are replaced or paid back, cards and old tree levels become points', () => {
  const s = createState(8);
  const old = JSON.parse(serialize(s));
  Object.assign(old, { saveVersion: 8, phase: 'level', light: 10, perks: { dmg: 2, hull: 1 }, picks: 1, cards: ['dmg', 'cash', 'heal'],
    loans: [4], wager: true, bands: [{ x: 1, y: 2, a: 0 }], archive: { edge: 1 }, banked: 5, tree: { tempo: 2, leit: 1 },
    modules: [{ id: 'force', paid: 16, value: 16 }, { id: 'curve', paid: 20, value: 20 }, { id: 'stock', paid: 20, value: 31 }, { id: 'loan', paid: 0, value: 0 }],
    shop: { offers: [{ kind: 'unit', type: 'hunter', price: 3, sold: false }], rerolls: 2, lock: 0 } });
  old.units = [{ ...old.units[0], type: 'hunter', tier: 3, copies: 4, bank: 0, boost: 0 }, { ...old.units[0], id: 9, type: 'collector', tier: 1, copies: 1 }];
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.equal(back.phase, 'shop');
  assert.deepEqual(back.units.map(u => [u.type, u.tier]), [['runner', 3], ['runner', 1]]);
  assert.ok(back.units.every(u => u.copies === undefined && u.hr === 0));
  assert.deepEqual(back.modules, [{ id: 'force' }]);
  assert.equal(back.light, 10 + 20 + 31, 'removed boosts pay back what they cost; the loan is forgiven');
  assert.equal(back.points, 2 + 1 + 1 + 3, 'every card and every old tree level is a point');
  assert.deepEqual(back.tree, {});
  for (const key of ['perks', 'cards', 'picks', 'loans', 'wager', 'bands', 'archive', 'banked']) assert.equal(back[key], undefined, key);
  assert.equal(back.booked, true);
  assert.equal(back.shop.offers.length, CONFIG.shop.offers, 'fresh offers');
  assert.ok(back.shop.offers.every(o => CONFIG.units[o.type] || M[o.type]));
  assert.ok(applyAction(back, { type: 'startWave' }));
  for (let i = 0; i < 300 && back.phase === 'wave'; i++) step(back);
});

test('every boost and every tree node has a sign of its own', async () => {
  const { MOD_GLYPH, NODE_GLYPH } = await import('../src/glyphs.js');
  const calls = [];
  const ctx = new Proxy({}, { get: (_, name) => (...args) => { calls.push(name); assert.ok(args.every(Number.isFinite) || name === 'arc', `${name}(${args})`); } });
  for (const [set, ids] of [[MOD_GLYPH, Object.keys(M)], [NODE_GLYPH, NODES.map(n => n.id)]]) {
    for (const id of ids) {
      assert.equal(typeof set[id], 'function', id);
      calls.length = 0;
      set[id](ctx);
      assert.ok(calls.length >= 2, `${id} draws something`);
    }
  }
});
