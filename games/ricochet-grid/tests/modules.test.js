// The modules of v0.6.5: path shape, bounce effects, legendary modules (VISION "Module").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, makeUnit, placeAtHome, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { step, beginWave, hurt } from '../src/sim/step.js';
import { spawnAt } from '../src/sim/enemies.js';
import { recalc, interestPer } from '../src/sim/mods.js';
import { offerCount, priceOf, rollShop } from '../src/sim/shop.js';
import { migrate } from '../src/sim/migrate.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { previewPath } from '../src/render.js';

const { w: W, h: H } = CONFIG.field;
const CX = W / 2, CY = H / 2, HZ = CONFIG.tickRate, M = CONFIG.modules;

/** A running wave with no planned enemies, the given units and modules. */
function arena(types = [], mods = []) {
  const s = createState(5);
  s.units = types.map(t => makeUnit(s, t));
  s.modules = mods.map(id => ({ id, paid: 0, value: 0 }));
  recalc(s);
  beginWave(s);
  s.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }]; // keeps the wave open
  return s;
}
const still = (e) => { e.speed = 0; return e; };

test('43 modules in four rarities; legendary modules come from wave 9 on only', () => {
  assert.ok(Object.keys(M).length >= 40);
  const legend = Object.keys(M).filter(id => M[id].rarity === 3);
  assert.equal(legend.length, 3);
  assert.ok(legend.every(id => M[id].once));
  const seen = (wave, archive = { vault: 1 }) => {
    const s = createState(9, { archive });
    s.wave = wave; s.light = 0;
    const got = new Set();
    for (let i = 0; i < 400; i++) { rollShop(s); for (const o of s.shop.offers) if (o.kind === 'mod') got.add(o.type); }
    return legend.filter(id => got.has(id)).length;
  };
  assert.equal(seen(8), 0);
  assert.ok(seen(16) >= 2);
  assert.equal(seen(16, {}), 0, 'legendary modules wait in the archive until the Tresor is open');
});

test('Kurve: a bouncer turns as it flies and keeps its speed; the preview follows the curve', () => {
  const s = arena(['runner'], ['curve']), u = s.units[0];
  const a0 = Math.atan2(u.vy, u.vx), v0 = Math.hypot(u.vx, u.vy);
  step(s); step(s); step(s);
  const turned = Math.atan2(Math.sin(Math.atan2(u.vy, u.vx) - a0), Math.cos(Math.atan2(u.vy, u.vx) - a0));
  assert.ok(Math.abs(turned - 3 * M.curve.fx.curve / HZ) < 1e-6, `turned ${turned}`);
  assert.ok(Math.abs(Math.hypot(u.vx, u.vy) - v0) < 1e-6);
  placeAtHome(u);
  assert.ok(previewPath(u, s) > 6, 'points between the bounces');
  const plain = arena(['runner']);
  assert.ok(previewPath(plain.units[0], plain) <= 5, 'a straight course needs its bounces only');
});

test('Aufladung: bounces since the last blow make the next blow harder, up to four', () => {
  const s = arena(['runner'], ['stack']), u = s.units[0];
  s.rt.stacks[0] = 9; // more than the cap can never count: the sim only adds below the cap
  s.rt.stacks[0] = CONFIG.bounce.stackMax;
  const e = still(spawnAt(s, 'brute', u.x, u.y, 0));
  e.hp = e.maxHp = 1e6;
  step(s);
  const dealt = 1e6 - e.hp, plain = CONFIG.units.runner.ram * u.power;
  assert.ok(Math.abs(dealt - plain * (1 + M.stack.fx.stack * CONFIG.bounce.stackMax)) < 1e-6, `dealt ${dealt}`);
  assert.equal(s.rt.stacks[0], 0, 'the charge is spent');
  for (let i = 0; i < 40 * HZ; i++) { step(s); assert.ok(s.rt.stacks[0] <= CONFIG.bounce.stackMax); }
});

test('Zwillingsfunke: every bounce throws two sparks', () => {
  const s = arena(['runner'], ['twin']);
  let shots = 0;
  for (let i = 0; i < 10 * HZ && !shots; i++) { step(s); shots = s.rt.shots.filter(o => o.alive).length; }
  assert.equal(shots, 2);
});

test('Echo doubles a shot by chance; Fernrohr lets the gunner reach further', () => {
  const s = arena(['gunner'], ['echo']), u = s.units[0];
  s.rt.m.echo = 1;
  still(spawnAt(s, 'brute', u.x + 100, u.y, 0));
  step(s);
  assert.equal(s.rt.shots.filter(o => o.alive).length, 2);

  const range = CONFIG.units.gunner.range;
  for (const [mods, fires] of [[[], false], [['scope'], true]]) {
    const t = arena(['gunner'], mods), g = t.units[0];
    g.vx = g.vy = 0;
    const far = still(spawnAt(t, 'brute', g.x, g.y, 0));
    far.x = g.x + (g.x < CX ? 1 : -1) * range * 1.2; far.y = g.y;
    step(t);
    assert.equal(t.rt.shots.some(o => o.alive), fires, `scope ${mods.length}`);
  }
});

test('Zunder: a wall of light slows what it burns; Resonanz widens the shock wave', () => {
  for (const [mods, slowed] of [[[], false], [['tinder'], true]]) {
    const s = arena([], mods);
    const e = spawnAt(s, 'brute', 200, CY, 3);
    Object.assign(s.rt.walls[0], { x1: 200, y1: CY - 30, x2: 200, y2: CY + 30, born: 0, until: 1e9, dmg: 0.1, slot: 0 });
    for (let i = 0; i < CONFIG.wall.check; i++) step(s);
    assert.equal(e.slowUntil > s.rt.waveTick, slowed);
  }
  const r = CONFIG.units.pulsar.pulseRadius;
  for (const [mods, hit] of [[[], false], [['resonance'], true]]) {
    const s = arena(['pulsar'], mods), u = s.units[0];
    const near = still(spawnAt(s, 'brute', u.x, u.y, 0)), far = still(spawnAt(s, 'brute', u.x, u.y, 0));
    far.x = u.x + (u.x < CX ? 1 : -1) * r * 1.15;
    step(s);
    assert.ok(near.hp < near.maxHp);
    assert.equal(far.hp < far.maxHp, hit, `resonance ${mods.length}`);
  }
});

test('Goldrand: light that falls close to the frame is worth one more', () => {
  const s = arena([], ['rim']);
  hurt(s, spawnAt(s, 'brute', 40, CY, 3), 1e6, 0);
  hurt(s, spawnAt(s, 'brute', CX - 100, CY, 3), 1e6, 0);
  const vals = s.rt.shards.filter(o => o.alive).map(o => o.val).sort();
  assert.deepEqual(vals, [CONFIG.enemies.brute.light, CONFIG.enemies.brute.light + 1]);
});

test('Versicherung pays after a wave with a hit; Zehnt lowers the interest step and never takes light the player lacks', () => {
  const s = arena([], ['insurance']);
  s.light = 0; s.last.damage = 5;
  s.rt.spawns = [];
  step(s);
  assert.equal(s.last.extra, M.insurance.fx.insure);
  assert.equal(s.light, M.insurance.fx.insure);
  const clean = arena([], ['insurance']);
  clean.light = 0; clean.rt.spawns = [];
  step(clean);
  assert.equal(clean.light, 0, 'no hit, no pay');
  const t = arena([], ['tithe']);
  assert.equal(interestPer(t), CONFIG.economy.interestPer - 2);
  t.light = 5; t.rt.spawns = [];
  step(t);
  assert.equal(t.light, 4);
  const poor = arena([], ['tithe']);
  poor.light = 0; poor.rt.spawns = [];
  step(poor);
  assert.equal(poor.light, 0);
});

test('Schlussverkauf: one offer less, everything cheaper; the shop never shows fewer than two offers', () => {
  const s = createState(3), before = priceOf(s, 'weaver');
  s.modules.push({ id: 'sale', paid: 0, value: 0 });
  recalc(s); rollShop(s);
  assert.equal(offerCount(s), CONFIG.shop.offers - 1);
  assert.equal(s.shop.offers.length, CONFIG.shop.offers - 1);
  assert.ok(priceOf(s, 'weaver') < before);
  s.rt.m.offers = -9;
  assert.equal(offerCount(s), 2);
});

test('Letztes Licht: once the core does not fall – it strikes back; the second time it falls', () => {
  const s = arena([], ['lastlight']);
  s.core.hp = 3;
  const near = still(spawnAt(s, 'brute', CX + 120, CY, 1)), far = still(spawnAt(s, 'brute', 40, 40, 0));
  const a = spawnAt(s, 'brute', CX + 20, CY, 1);
  for (let i = 0; i < HZ && a.alive; i++) step(s);
  assert.equal(s.phase, 'wave');
  assert.equal(s.revived, true);
  assert.equal(s.core.hp, Math.ceil(s.core.maxHp * CONFIG.core.reviveShare));
  assert.ok(!near.alive, 'enemies close to the core fall');
  assert.ok(far.alive);
  // The save remembers it.
  assert.equal(JSON.parse(serialize(s)).revived, true);
  s.core.hp = 3;
  const b = spawnAt(s, 'brute', CX + 20, CY, 1);
  for (let i = 0; i < HZ && b.alive; i++) step(s);
  assert.equal(s.phase, 'lost');
});

test('Hauptgewinn: the wager brings twice the bonus', () => {
  const s = createState(4);
  s.modules.push({ id: 'jackpot', paid: 0, value: 0 });
  recalc(s);
  assert.equal(s.core.maxHp, CONFIG.core.hp - 15);
  applyAction(s, { type: 'wager', on: true });
  applyAction(s, { type: 'startWave' });
  assert.equal(s.rt.lightMul, 1 + CONFIG.wager.light + 1);
});

test('a save of version 4 loads: the core has not been saved by Letztes Licht yet', () => {
  const old = JSON.parse(serialize(createState(8)));
  delete old.revived; old.saveVersion = 4;
  const s = deserialize(JSON.stringify(old));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.revived, false);
  assert.equal(migrate({ ...old }).revived, false);
});

test('every module has a sign of its own', async () => {
  const { MOD_GLYPH } = await import('../src/glyphs.js');
  const calls = [];
  const ctx = new Proxy({}, { get: (_, name) => (...args) => { calls.push(name); assert.ok(args.every(Number.isFinite) || name === 'arc', `${name}(${args})`); } });
  for (const id of Object.keys(M)) {
    assert.equal(typeof MOD_GLYPH[id], 'function', id);
    calls.length = 0;
    MOD_GLYPH[id](ctx);
    assert.ok(calls.length >= 2, `${id} draws something`);
  }
});
