// M1 "Ich spiele": aiming before the wave, flicking and the core pulse inside it, the first run that opens
// step by step, the buying help, the leaks on the end screen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, makeUnit, unlocked, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { step, beginWave } from '../src/sim/step.js';
import { spawnAt } from '../src/sim/enemies.js';
import { recalc } from '../src/sim/mods.js';
import { placeAtHome } from '../src/sim/state.js';

const placeAtHomeAll = (s) => { for (const u of s.units) placeAtHome(u); };
import { respaceOrbit, rollShop } from '../src/sim/shop.js';
import { waveDef, planWave } from '../src/sim/waves.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { newMeta, menuOpen } from '../src/sim/meta.js';
import { setEmitter } from '../src/sim/events.js';
import { playRun, passive, goodBot, pilot } from './bots.js';

const { w: W, h: H } = CONFIG.field, CX = W / 2, CY = H / 2, F = CONFIG.flick, P = CONFIG.pulse, T = CONFIG.tickRate;

/** A point 200 px from unit `u` in direction `a` (where a finger drags to). */
const toward = (u, a) => ({ x: u.x + Math.cos(a) * 200, y: u.y + Math.sin(a) * 200 });

/** A running wave with the given units and no enemies of its own. */
function arena(types = ['runner']) {
  const s = createState(5);
  s.units = [];
  for (const t of types) s.units.push(makeUnit(s, t));
  respaceOrbit(s);
  recalc(s);
  beginWave(s);
  s.rt.spawns = [{ tick: 1e9, type: 'runner', edge: 0, t: 0.5 }];
  return s;
}

test('aiming: every unit is steered in the workshop by a point – direction, circle, axis, eight or place', () => {
  const s = createState(3);
  const u = s.units[0], home = [u.hx, u.hy];
  assert.ok(applyAction(s, { type: 'place', id: u.id, ...toward(u, 0.5) }));
  assert.ok(Math.abs(u.ha - 0.5) < 1e-9);
  assert.deepEqual([u.hx, u.hy], home, 'a bouncer keeps its start point');
  applyAction(s, { type: 'startWave' });
  step(s);
  assert.ok(Math.abs(Math.atan2(u.vy, u.vx) - 0.5) < 1e-9, 'the wave starts in the aimed direction');
  const t = createState(3);
  t.units = [makeUnit(t, 'shuttle'), makeUnit(t, 'orbiter'), makeUnit(t, 'anchor')];
  recalc(t);
  const [sh, o, an] = t.units;
  assert.ok(applyAction(t, { type: 'place', id: sh.id, x: CX + 100, y: CY + 100 }));
  assert.ok(Math.abs(sh.ha - Math.PI / 4) < 1e-9, 'the axis of a shuttle');
  assert.ok(applyAction(t, { type: 'place', id: o.id, x: CX, y: CY - 250 }));
  assert.ok(Math.abs(o.x - CX) < 1e-6 && Math.abs(o.y - (CY - 250)) < 1e-6, 'the orbiter takes the circle under the finger');
  assert.ok(applyAction(t, { type: 'place', id: o.id, x: CX, y: CY - 900 }));
  assert.equal(o.orbit, CONFIG.orbitRange[1], 'circles stay inside their range');
  assert.ok(applyAction(t, { type: 'place', id: an.id, x: 300, y: 200 }));
  assert.deepEqual([an.x, an.y], [300, 200], 'the anchor is set down where the finger is');
  assert.equal(applyAction(t, { type: 'place', id: o.id }), false, 'a place needs a point');
});

test('flick: grab slows time, letting go sets the course, costs one focus and gives a push for a short time', () => {
  const s = arena();
  const u = s.units[0], power = u.power;
  assert.equal(s.rt.focus, CONFIG.focus.max);
  assert.equal(applyAction(s, { type: 'flick', ...toward(u, 1) }), false, 'nothing is held');
  assert.ok(applyAction(s, { type: 'grab', id: u.id }));
  // Time eases down: the first ticks still run, then about 15 of 100 calls move the wave.
  for (let i = 0; i < 30; i++) step(s);
  assert.equal(s.rt.pace, F.slow);
  const before = s.rt.waveTick;
  for (let i = 0; i < 100; i++) step(s);
  assert.ok(Math.abs(s.rt.waveTick - before - 100 * F.slow) <= 1, `ticks ${s.rt.waveTick - before}`);
  assert.ok(applyAction(s, { type: 'flick', ...toward(u, Math.PI / 3) }));
  assert.equal(s.rt.held, -1);
  assert.ok(s.rt.focus < CONFIG.focus.max && s.rt.focus > CONFIG.focus.max - 1.1);
  assert.ok(Math.abs(Math.atan2(u.vy, u.vx) - Math.PI / 3) < 1e-9, 'new course');
  assert.ok(Math.abs(u.power - power * F.dmg) < 1e-9, 'the blow is harder');
  // The push: faster than normal for F.time seconds, then everything is as before.
  for (let i = 0; i < 12; i++) step(s); // time eases back up
  const x0 = u.x, y0 = u.y;
  step(s);
  assert.ok(Math.hypot(u.x - x0, u.y - y0) > (u.spd / T) * (F.speed - 0.05), 'faster');
  for (let i = 0; i < F.time * T + 10; i++) step(s);
  assert.equal(u.kick, 0);
  assert.ok(Math.abs(u.power - power) < 1e-9, 'the push is over');
  assert.equal(s.stats.flicks, 1);
});

test('flick: a flicked blow hurts more than a normal one', () => {
  const dmg = (flicked) => {
    const s = arena();
    const u = s.units[0];
    u.x = 300; u.y = 300; u.vx = u.spd; u.vy = 0;
    if (flicked) { applyAction(s, { type: 'grab', id: u.id }); applyAction(s, { type: 'flick', ...toward(u, 0) }); }
    const e = spawnAt(s, 'elite', 420, 300, 3);
    const hp = e.hp;
    for (let i = 0; i < 20; i++) step(s);
    return hp - e.hp;
  };
  assert.ok(Math.abs(dmg(true) - dmg(false) * F.dmg) < 1e-6);
});

test('flick: focus has three stores, fills over time and by kills; without focus nothing can be grabbed; drop is free', () => {
  const s = arena();
  const u = s.units[0];
  for (let k = 0; k < CONFIG.focus.max; k++) { assert.ok(applyAction(s, { type: 'grab', id: u.id })); assert.ok(applyAction(s, { type: 'flick', ...toward(u, k) })); }
  assert.ok(s.rt.focus < 1e-9);
  assert.equal(applyAction(s, { type: 'grab', id: u.id }), false, 'empty');
  for (let i = 0; i < T; i++) step(s);
  assert.ok(Math.abs(s.rt.focus - CONFIG.focus.perSecond) < 1e-6, 'one second of time');
  const f = s.rt.focus;
  const e = spawnAt(s, 'runner', 50, 50, 0);
  e.hp = 0.1; u.x = 50; u.y = 50;
  step(s);
  assert.ok(!e.alive && s.rt.focus > f + CONFIG.focus.perKill - 1e-6, 'a kill');
  s.rt.focus = 1;
  assert.ok(applyAction(s, { type: 'grab', id: u.id }));
  assert.ok(applyAction(s, { type: 'drop' }));
  assert.equal(s.rt.focus, 1, 'letting go without a flick costs nothing');
  assert.equal(applyAction(s, { type: 'grab', id: 999 }), false, 'no such unit');
  // A finger that never lets go: time runs on by itself.
  applyAction(s, { type: 'grab', id: u.id });
  for (let i = 0; i < F.hold * T + 2; i++) step(s);
  assert.equal(s.rt.held, -1);
});

test('steer in a wave: every unit can be steered – a ring changes its circle and way round, an axis and the eight turn, the anchor moves', () => {
  const s = arena(['orbiter', 'shuttle', 'weaver', 'anchor', 'gunner']);
  const [o, sh, w, an, g] = s.units;
  s.rt.focus = 3; s.rt.m = {};
  step(s);
  const steer = (u, x, y) => { s.rt.focus = 3; applyAction(s, { type: 'grab', id: u.id }); return applyAction(s, { type: 'flick', x, y }); };
  // Straight out: a wider circle, the same way round.
  const r = Math.hypot(o.x - CX, o.y - CY), out = { x: CX + (o.x - CX) * 2, y: CY + (o.y - CY) * 2 };
  assert.ok(steer(o, out.x, out.y));
  assert.equal(o.dir, 1);
  assert.ok(Math.abs(o.orbit - 2 * r) < 1e-6 && Math.abs(Math.hypot(o.x - CX, o.y - CY) - 2 * r) < 1e-6, 'on the new circle at once');
  for (let i = 0; i < 20; i++) step(s);
  assert.ok(Math.abs(Math.hypot(o.x - CX, o.y - CY) - 2 * r) < 1e-6, 'and it stays there');
  // Sideways against its course: the other way round.
  const oa = o.oa;
  assert.ok(steer(o, o.x - Math.cos(o.ang) * 60, o.y - Math.sin(o.ang) * 60));
  assert.equal(o.dir, -1);
  for (let i = 0; i < 20; i++) step(s);
  assert.ok(o.oa < oa, 'the orbiter runs the other way round');
  // The next wave starts on the circle of the workshop again.
  placeAtHomeAll(s);
  assert.equal(o.orbit, CONFIG.units.orbiter.orbit);
  beginWave(s);
  assert.ok(steer(sh, CX, CY - 300));
  assert.ok(Math.abs(sh.ha - Math.PI / 2) < 1e-9, 'the shuttle now runs north–south');
  assert.ok(Math.abs(Math.atan2(sh.y - CY, sh.x - CX) - Math.PI / 2) < 1e-6 || Math.abs(Math.atan2(sh.y - CY, sh.x - CX) + Math.PI / 2) < 1e-6, 'on its new axis');
  assert.ok(steer(w, CX + 100, CY + 100));
  assert.ok(Math.abs(w.ha - Math.PI / 4) < 1e-9, 'the eight turns');
  assert.ok(steer(an, 900, 150));
  assert.deepEqual([an.x, an.y], [900, 150], 'the anchor moves');
  assert.ok(steer(g, g.x, g.y + 100));
  assert.ok(Math.abs(Math.atan2(g.vy, g.vx) - Math.PI / 2) < 1e-9, 'a gunner takes the new direction');
});

test('the same actions at the same ticks give the same wave (flicks and pulses are part of the sim)', () => {
  const run = () => {
    const s = createState(9);
    applyAction(s, { type: 'place', id: s.units[0].id, ...toward(s.units[0], 2.2) });
    applyAction(s, { type: 'startWave' });
    for (let i = 0; i < 900 && s.phase === 'wave'; i++) {
      if (i === 100) applyAction(s, { type: 'grab', id: s.units[0].id });
      if (i === 160) applyAction(s, { type: 'flick', x: 400, y: 100 });
      if (i === 400) applyAction(s, { type: 'pulse' });
      step(s);
    }
    return serialize(s) + s.rt.waveTick + s.units[0].x;
  };
  assert.equal(run(), run());
});

test('core pulse: hurts and throws back every enemy in reach, then needs about 20 seconds', () => {
  const s = arena();
  s.units[0].x = 50; s.units[0].y = 50; s.units[0].vx = 0; s.units[0].vy = 0;
  const near = spawnAt(s, 'brute', CX + 120, CY, 1), far = spawnAt(s, 'brute', CX + P.radius + 80, CY, 1), boss = spawnAt(s, 'ram', CX, CY - 150, 0);
  const hp = near.hp, bossHp = boss.hp, by = boss.y;
  let seen = 0;
  setEmitter((kind) => { if (kind === 'corePulse') seen++; });
  assert.ok(applyAction(s, { type: 'pulse' }));
  setEmitter(null);
  assert.equal(seen, 1);
  assert.equal(hp - near.hp, P.dmg, 'damage of wave 1');
  assert.equal(far.hp, far.maxHp, 'out of reach');
  assert.equal(bossHp - boss.hp, P.dmg, 'a boss takes the damage …');
  for (let i = 0; i < P.pushTime * T + 1; i++) step(s);
  assert.ok(Math.abs(near.x - (CX + 120 + P.push)) < 3, `thrown back to ${near.x}`);
  assert.ok(Math.abs(boss.y - by) < 1 || boss.kb === 0, '… but is not thrown');
  assert.equal(boss.kb, 0);
  step(s);
  assert.ok(near.x < CX + 120 + P.push + 1, 'it walks towards the core again');
  assert.equal(applyAction(s, { type: 'pulse' }), false, 'not ready');
  for (let i = 0; i < P.cooldown * T; i++) step(s);
  assert.ok(applyAction(s, { type: 'pulse' }), 'ready again');
  assert.ok(P.cooldown >= 15 && P.cooldown <= 25);
});

test('first run: one thing at a time – shop from wave 2, boosts from wave 3, tree from wave 4', () => {
  const s = createState(4, { intro: true });
  assert.equal(applyAction(s, { type: 'buy', i: 0 }), false, 'workshop 1: aim and start, nothing to buy');
  assert.equal(applyAction(s, { type: 'reroll' }), false);
  s.wave = 2; s.light = 500;
  rollShop(s);
  assert.deepEqual(s.shop.offers.map(o => o.type), CONFIG.start.offers, 'the guided offers wait for the first shop');
  for (let n = 0; n < 12; n++) { applyAction(s, { type: 'reroll' }); assert.ok(s.shop.offers.every(o => o.kind === 'unit'), 'no boosts yet'); }
  assert.ok(applyAction(s, { type: 'buy', i: 0 }));
  s.points = 1;
  assert.equal(applyAction(s, { type: 'tree', id: 'tempo' }), false, 'no tree yet');
  s.wave = 4;
  assert.ok(unlocked(s, 'mods') && unlocked(s, 'tree'));
  assert.ok(applyAction(s, { type: 'tree', id: 'tempo' }));
  // Every later run has everything from the start.
  const full = createState(4);
  full.points = 1;
  assert.ok(applyAction(full, { type: 'tree', id: 'tempo' }));
});

test('first run: a bot that aims, flicks and buys plays it through the opening waves', () => {
  let past = 0;
  for (let seed = 1; seed <= 8; seed++) if (playRun(seed, goodBot(), { hands: pilot(), intro: true }).wave > 8) past++;
  assert.ok(past >= 6, `${past} of 8 runs got past wave 8`);
});

test('title: only "Spielen" until the first win or the third run', () => {
  const meta = newMeta();
  assert.equal(menuOpen(meta), false);
  meta.runs = 2;
  assert.equal(menuOpen(meta), false);
  meta.runs = 3;
  assert.equal(menuOpen(meta), true);
  assert.equal(menuOpen({ ...newMeta(), feats: { win: true } }), true);
});

test('bigger and fuller: wave 1 has more, weaker enemies; five are on the field by second 3; a passive player sees it end within 25 s', () => {
  const row = waveDef(1);
  assert.ok(row.mix.runner >= 12 && row.hp < 1 && row.rush > 1 && row.hit < 1);
  const s = createState(2);
  const plan = planWave(s);
  assert.ok(plan.filter(p => p.tick <= 3 * T).length >= 4, 'something is going on by second 3');
  for (let seed = 1; seed <= 8; seed++) {
    const r = playRun(seed, passive);
    assert.ok(r.ticks[0] <= 25 * T, `seed ${seed}: wave 1 took ${(r.ticks[0] / T).toFixed(1)} s`);
  }
  assert.ok(CONFIG.units.runner.r >= 22 && CONFIG.enemies.runner.r >= 14, 'about 1.6 times the old size');
});

test('why lost: damage at the core is booked by the section of the frame and by the type of the enemy', () => {
  const s = arena();
  s.wave = 7; // a wave whose enemies hit in full (the first three hurt the core less)
  s.units[0].x = 50; s.units[0].y = 50; s.units[0].vx = 0; s.units[0].vy = 0;
  const e = spawnAt(s, 'runner', W, H * 0.9, 1); // east edge, lowest third
  assert.equal(e.seg, 1 * CONFIG.leakParts + 2);
  e.x = CX + 10; e.y = CY;
  spawnAt(s, 'brute', 5, 0, 0).x = CX; // north edge, first third
  s.rt.enemies[1].y = CY - 10;
  step(s);
  const leak = s.stats.leak;
  assert.equal(leak[5], CONFIG.enemies.runner.hit);
  assert.equal(leak[0], CONFIG.enemies.brute.hit);
  assert.equal(leak.reduce((a, b) => a + b), CONFIG.core.hp - s.core.hp);
  assert.deepEqual(s.stats.by, { runner: CONFIG.enemies.runner.hit, brute: CONFIG.enemies.brute.hit });
  for (const type of Object.keys(CONFIG.enemies)) assert.ok(CONFIG.advice[type] && CONFIG.advice[type].split(' ').length <= 12, type);
});

test('a save of version 7 loads: past the first run, with empty leak counters', () => {
  const old = JSON.parse(serialize(createState(8)));
  delete old.intro; delete old.stats.leak; delete old.stats.by; delete old.stats.flicks;
  old.saveVersion = 7;
  const s = deserialize(JSON.stringify(old));
  assert.equal(s.saveVersion, SAVE_VERSION);
  assert.equal(s.intro, false);
  assert.equal(s.stats.leak.length, 4 * CONFIG.leakParts);
  assert.deepEqual(s.stats.by, {});
  assert.ok(applyAction(s, { type: 'startWave' }));
  assert.equal(s.rt.focus, CONFIG.focus.max);
  // A first run keeps its flag through a save.
  assert.equal(deserialize(serialize(createState(8, { intro: true }))).intro, true);
});
