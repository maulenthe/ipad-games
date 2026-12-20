// Modules, keyword sets, level-up cards, wager, loans and the stock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, makeUnit } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { step, beginWave, levelCost, hurt, perkGain } from '../src/sim/step.js';
import { setEmitter } from '../src/sim/events.js';
import { rollShop, rerollCost, sellValue, moduleValue, respaceOrbit, boardBlock, canBuy } from '../src/sim/shop.js';
import { recalc, setCount, setLevel, interestCap } from '../src/sim/mods.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { spawnAt } from '../src/sim/enemies.js';
import { planWave } from '../src/sim/waves.js';

const { w: W, h: H } = CONFIG.field;
const M = CONFIG.modules;

function shop(types = ['runner']) {
  const s = createState(8);
  s.units = [];
  for (const t of types) s.units.push(makeUnit(s, t));
  respaceOrbit(s);
  s.light = 500;
  recalc(s);
  return s;
}
/** Buys module `id` for its base price. */
function give(s, id) {
  s.shop.offers[0] = { kind: 'mod', type: id, price: M[id].price, sold: false };
  assert.ok(applyAction(s, { type: 'buy', i: 0 }), id);
}
/** Starts a wave that stays open and empty. */
function arena(s) {
  beginWave(s);
  s.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }];
  return s;
}
/** Ends the running wave now. */
function finish(s) {
  s.rt.spawns = [];
  for (const e of s.rt.enemies) e.alive = false;
  s.rt.alive = 0;
  step(s);
  while (s.phase === 'level') applyAction(s, { type: 'pick', i: 0 });
}

test('a module costs light, has no slot limit and changes the numbers of the units with its keyword', () => {
  const s = shop(['runner', 'orbiter']);
  const [runner, orbiter] = s.units;
  const speed = runner.spd, power = runner.power, ring = orbiter.spd;
  give(s, 'spring');
  assert.equal(s.light, 500 - M.spring.price);
  assert.ok(Math.abs(runner.spd - speed * 1.2) < 1e-9);
  // −10 % damage is the price of the module; the second part of the set "Abprall" gives +10 % back.
  assert.ok(Math.abs(runner.power - power * (1 + M.spring.fx['dmg.abprall'] + CONFIG.sets.abprall.values[0])) < 1e-9);
  assert.equal(orbiter.spd, ring, 'no keyword, no change');
  for (let i = 0; i < 9; i++) give(s, 'force');
  assert.equal(s.modules.length, 10);
  assert.equal(s.units.length, 2);
});

test('keyword sets count unit types and modules; the bonus starts at 2, 4 and 6 parts', () => {
  const s = shop(['runner']);
  assert.equal(setCount(s, 'abprall'), 1);
  const before = s.units[0].power;
  give(s, 'dynamo'); // abprall + licht
  assert.equal(setCount(s, 'abprall'), 2);
  assert.equal(setLevel('abprall', 2), 1);
  assert.ok(Math.abs(s.units[0].power - before * (1 + CONFIG.sets.abprall.values[0])) < 1e-9);
  assert.equal(setLevel('abprall', 3), 1);
  assert.equal(setLevel('abprall', 4), 2);
  assert.equal(setLevel('abprall', 9), 3);
  // Selling takes the bonus away again.
  assert.ok(applyAction(s, { type: 'sellModule', i: 0 }));
  assert.ok(Math.abs(s.units[0].power - before) < 1e-9);
});

test('core modules: Panzerung adds integrity at once, Übertakt cuts it, the shield takes the first hits of a wave', () => {
  const s = shop();
  give(s, 'plate');
  assert.equal(s.core.maxHp, CONFIG.core.hp + M.plate.fx.coreHp);
  assert.equal(s.core.hp, s.core.maxHp);
  give(s, 'overclock');
  assert.equal(s.core.maxHp, CONFIG.core.hp + M.plate.fx.coreHp + M.overclock.fx.coreHp);
  assert.equal(s.core.hp, s.core.maxHp, 'cut off, never above the maximum');
  give(s, 'guard');
  s.units = []; recalc(s);
  arena(s);
  s.wave = 7; // a wave whose enemies hit the core in full (the first three hurt it less)
  const hp = s.core.hp;
  for (let k = 0; k < 3; k++) spawnAt(s, 'runner', W / 2 - 45, H / 2 + k, 3);
  for (let i = 0; i < 40; i++) step(s);
  assert.equal(s.core.hp, hp - CONFIG.enemies.runner.hit, 'two of three hits are caught');
});

test('Dornen answer a hit on the core, Prallwelle answers a bounce', () => {
  const s = shop(['runner']);
  give(s, 'thorns');
  give(s, 'shock');
  arena(s);
  const near = spawnAt(s, 'brute', W / 2 + 100, H / 2, 1);
  near.speed = 0;
  spawnAt(s, 'runner', W / 2 - 45, H / 2, 3);
  for (let i = 0; i < 30; i++) step(s);
  assert.equal(near.hp, near.maxHp - M.thorns.fx.thorns);
  // Prallwelle: an enemy that waits where the runner will bounce.
  const u = s.units[0];
  let done = false, target = null;
  setEmitter((kind, x, y) => { if (kind === 'bounce' && !done) { done = true; target = { x: u.x, y: u.y }; } });
  for (let i = 0; i < 600 && !done; i++) step(s);
  setEmitter(null);
  assert.ok(done);
  // Same seed, same path: put a tough enemy near the bounce point and replay.
  const s2 = shop(['runner']);
  give(s2, 'shock');
  arena(s2);
  const e = spawnAt(s2, 'brute', Math.min(W - 20, Math.max(20, target.x + 40)), Math.min(H - 20, Math.max(20, target.y + 40)), 0);
  e.speed = 0; e.hp = e.maxHp = 1000;
  let hit = false;
  setEmitter((kind) => { if (kind === 'bounce') hit = true; });
  for (let i = 0; i < 600 && !hit; i++) step(s2);
  setEmitter(null);
  assert.ok(e.hp <= 1000 - M.shock.fx.bounceShock, `shock wave, hp ${e.hp}`);
});

test('economy modules: Sparbuch, Recycler, Prämie, Dynamo', () => {
  const s = shop(['runner']);
  assert.equal(interestCap(s), CONFIG.economy.interestCap);
  give(s, 'savings');
  assert.equal(interestCap(s), CONFIG.economy.interestCap + 5);
  const unit = s.units[0];
  unit.paid = 20;
  assert.equal(sellValue(s, unit), 10);
  give(s, 'recycler');
  assert.equal(sellValue(s, unit), 20);
  give(s, 'bounty');
  give(s, 'dynamo');
  arena(s);
  for (let i = 0; i < 60 * 40; i++) step(s);
  assert.ok(s.rt.bounces >= CONFIG.bounce.dynamoEvery);
  const dynamo = Math.floor(s.rt.bounces / CONFIG.bounce.dynamoEvery);
  assert.equal(s.last.collected, dynamo);
  finish(s);
  assert.equal(s.last.extra, M.bounty.fx.bounty + CONFIG.sets.licht.values[setLevel('licht', setCount(s, 'licht')) - 1], 'bounty for a clean wave plus the set');
});

test('the Hehler halves one offer and makes rerolls dearer', () => {
  const s = shop();
  const base = rerollCost(s);
  give(s, 'fence');
  assert.equal(rerollCost(s), base + M.fence.fx.rerollAdd);
  rollShop(s);
  const deals = s.shop.offers.filter(o => o.deal);
  assert.equal(deals.length, 1);
  const o = deals[0], full = o.kind === 'unit' ? CONFIG.units[o.type].price : M[o.type].price;
  assert.equal(o.price, Math.ceil(full * CONFIG.shop.hehlerCut));
  assert.ok(!s.shop.offers.some(x => x.kind === 'mod' && x.type === 'fence'), 'a once-module is not offered again');
});

test('a loan pays out now and takes its rate for ten waves; it cannot be sold', () => {
  const s = shop();
  s.light = 0;
  give(s, 'loan');
  assert.equal(s.light, CONFIG.loan.gain);
  assert.equal(applyAction(s, { type: 'sellModule', i: 0 }), false);
  assert.equal(moduleValue(s, s.modules[0]), -1);
  s.units = []; recalc(s);
  let paid = 0;
  for (let w = 0; w < CONFIG.loan.waves + 2; w++) {
    s.light = 100; s.core.hp = s.core.maxHp;
    arena(s); finish(s);
    paid += s.last.loan;
  }
  assert.equal(paid, CONFIG.loan.pay * CONFIG.loan.waves);
  assert.equal(s.modules.length, 0, 'the loan is gone when it is paid');
  // A poor player pays what there is, never below zero.
  const p = shop(); p.light = 0; give(p, 'loan'); p.light = 2; p.units = []; recalc(p);
  arena(p); finish(p);
  assert.ok(p.light >= 0 && p.last.loan <= CONFIG.loan.pay);
});

test('the stock moves every wave inside its band and sells for its value', () => {
  const s = shop();
  give(s, 'stock');
  s.units = []; recalc(s);
  let value = s.modules[0].value;
  assert.equal(value, M.stock.price);
  for (let w = 0; w < 6; w++) {
    arena(s); finish(s);
    const now = s.modules[0].value;
    assert.ok(now >= Math.floor(value * CONFIG.stock.low) && now <= Math.ceil(value * CONFIG.stock.high), `${value} -> ${now}`);
    value = now;
  }
  const light = s.light;
  assert.ok(applyAction(s, { type: 'sellModule', i: 0 }));
  assert.equal(s.light, light + value);
});

test('collected light is experience: a level gives one of three cards, the card changes the numbers', () => {
  const s = shop(['orbiter']);
  arena(s);
  s.rt.dropScale = 1; // every enemy drops its light (the first waves hold more enemies than their light budget pays)
  const u = s.units[0];
  const need = levelCost(1) + levelCost(2);
  for (let k = 0; k < Math.ceil(need / CONFIG.enemies.brute.light); k++) {
    const e = spawnAt(s, 'brute', u.x, u.y, 0);
    hurt(s, e, 1e6, 0);
  }
  step(s);
  assert.ok(s.xp >= need);
  s.rt.spawns = [];
  for (const e of s.rt.enemies) e.alive = false;
  s.rt.alive = 0;
  step(s);
  assert.equal(s.phase, 'level');
  assert.equal(s.picks, 2);
  assert.equal(new Set(s.cards).size, CONFIG.level.cards);
  assert.equal(applyAction(s, { type: 'buy', i: 0 }), false, 'cards first');
  s.cards = ['dmg', 'hull', 'cash'];
  const power = u.power;
  assert.ok(applyAction(s, { type: 'pick', i: 0 }));
  assert.ok(Math.abs(u.power - power * (1 + CONFIG.perks.dmg.fx['dmg.all'])) < 1e-9);
  assert.equal(s.phase, 'level');
  s.cards = ['dmg', 'hull', 'cash'];
  const light = s.light;
  assert.ok(applyAction(s, { type: 'pick', i: 2 }));
  assert.equal(s.light, light + CONFIG.perks.cash.cash);
  assert.equal(s.phase, 'shop');
  assert.equal(s.shop.offers.filter(o => !o.sold).length, CONFIG.shop.offers, 'fresh offers');
});

test('the wager brings more enemies and more light from that wave, for one wave', () => {
  const s = shop(['orbiter']);
  s.wave = 4;
  const plain = planWave(s).length;
  assert.ok(applyAction(s, { type: 'wager', on: true }));
  const more = planWave(s).length;
  assert.ok(more >= plain * (1 + CONFIG.wager.enemies) - 1 && more > plain);
  arena(s);
  s.rt.dropScale = 1;
  const u = s.units[0], light = s.light;
  for (let k = 0; k < 10; k++) hurt(s, spawnAt(s, 'brute', u.x, u.y, 0), 1e6, 0);
  step(s);
  assert.equal(s.light - light, Math.floor(10 * CONFIG.enemies.brute.light * (1 + CONFIG.wager.light)));
  finish(s);
  assert.equal(s.wager, false);
});

test('a save from before the modules (v2) loads and plays on', () => {
  const s = createState(3);
  const old = JSON.parse(serialize(s));
  old.saveVersion = 2;
  for (const key of ['modules', 'perks', 'xp', 'level', 'picks', 'cards', 'loans', 'wager']) delete old[key];
  for (const o of old.shop.offers) delete o.kind;
  const back = deserialize(JSON.stringify(old));
  assert.deepEqual(back.modules, []);
  assert.ok(back.shop.offers.every(o => o.kind === 'unit'));
  assert.ok(applyAction(back, { type: 'buy', i: 0 }));
  assert.ok(applyAction(back, { type: 'startWave' }));
  for (let i = 0; i < 300; i++) step(back);
});

test('every module and every perk has a text and only known effect keys and keywords', () => {
  const known = new Set(['dmg.all', 'speed.all', 'shot', 'burn', 'rate', 'wallLife', 'collect', 'pierce', 'orbitR', 'coreHp', 'shield', 'thorns',
    'surge', 'repair', 'interestCap', 'bounty', 'sellShare', 'deal', 'rerollAdd', 'bounceShock', 'bounceBoost', 'dynamo', 'afterimage', 'waveLight',
    'curve', 'homing', 'stack', 'twin', 'echo', 'range', 'wallSlow', 'pulseR', 'edgeLight', 'interestPer', 'discount', 'offers', 'insure', 'revive', 'wagerLight']);
  for (const tag of Object.keys(CONFIG.sets)) { known.add(`dmg.${tag}`); known.add(`speed.${tag}`); }
  assert.ok(Object.keys(M).length >= 40, 'VISION: 40 modules or more');
  for (const [id, mod] of Object.entries(M)) {
    assert.ok(mod.text.length > 5 && mod.text.length <= 48, `${id}: ${mod.text.length} characters`);
    for (const key of Object.keys(mod.fx)) assert.ok(known.has(key), `${id}: ${key}`);
    for (const tag of mod.tags) assert.ok(CONFIG.sets[tag], `${id}: ${tag}`);
  }
  for (const [id, perk] of Object.entries(CONFIG.perks)) for (const key of Object.keys(perk.fx)) assert.ok(known.has(key), `${id}: ${key}`);
  for (const set of Object.values(CONFIG.sets)) assert.ok(known.has(set.fx));
});

test('a level-up card shows what its pick does: the value now and the value after', () => {
  for (const id of Object.keys(CONFIG.perks)) {
    const s = createState(5), perk = CONFIG.perks[id], key = Object.keys(perk.fx)[0];
    s.phase = 'level'; s.picks = 1; s.cards = [id];
    s.core.hp = s.core.maxHp - 2; // a heal never lifts the core above its full integrity
    const read = () => (perk.heal ? s.core.hp : perk.cash ? s.light : key === 'coreHp' ? s.core.maxHp : key === 'interestCap' ? interestCap(s) : s.rt.m[key] || 0);
    const [now, then] = perkGain(s, id);
    assert.equal(now, read(), id);
    assert.ok(applyAction(s, { type: 'pick', i: 0 }));
    assert.ok(Math.abs(read() - then) < 1e-9, `${id}: shown ${then}, got ${read()}`);
    assert.notEqual(then, now, id);
  }
});

test('A full board blocks a new unit for its slots, not for its price; parts and modules stay open', () => {
  const s = shop(['runner', 'orbiter', 'gunner', 'tracer', 'weaver', 'hunter']);
  const offer = (kind, type) => (s.shop.offers[0] = { kind, type, price: 10, sold: false });
  assert.equal(boardBlock(s, offer('unit', 'pulsar')), 'slots');
  assert.equal(canBuy(s, 0), false, 'light alone does not buy a seventh unit');
  assert.equal(boardBlock(s, offer('unit', 'runner')), '', 'a part merges without a slot');
  assert.ok(canBuy(s, 0));
  assert.equal(boardBlock(s, offer('mod', 'spring')), '');
  s.units[0].copies = 1 << (CONFIG.tier.max - 1);
  assert.equal(boardBlock(s, offer('unit', 'runner')), 'done', 'a complete unit takes no more parts');
  assert.equal(canBuy(s, 0), false);
  // Selling one unit opens the slot again.
  assert.ok(applyAction(s, { type: 'sell', id: s.units[5].id }));
  assert.equal(boardBlock(s, offer('unit', 'pulsar')), '');
  s.light = 9;
  assert.equal(canBuy(s, 0), false, 'a free slot does not pay the price');
});
