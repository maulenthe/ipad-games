// The player: the stick under the finger, the run of the core, light, hits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createStick } from '../src/engine/stick.js';
import { createState } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { beginWave, step } from '../src/sim/step.js';
import { spawnAt } from '../src/sim/enemies.js';
import { hitCore } from '../src/sim/core.js';
import { random } from '../src/engine/rng.js';
import { serialize } from '../src/sim/save-format.js';

/** A wave without arrivals and without units. */
export function quiet(seed = 1, opt = {}) {
  const s = createState(seed, opt);
  beginWave(s);
  s.rt.spawns = []; s.units = [];
  return s;
}
const run = (s, n) => { for (let i = 0; i < n; i++) step(s); };

test('stick: pulls from where the finger lands, full pull after a short way, silent in the middle', () => {
  const S = CONFIG.stick, k = createStick(S);
  k.down(1, 300, 300); k.move(1, 300 + S.dead - 1, 300);
  assert.deepEqual([k.vx, k.vy], [0, 0]);
  k.move(1, 300 + S.full, 300);
  assert.ok(Math.abs(k.vx - 1) < 1e-9 && k.vy === 0);
  k.move(1, 300, 280);
  assert.ok(k.vy < 0 && k.vy > -1, 'a short drag runs slowly');
});

test('stick: a finger far out drags the base along – turning round answers at once', () => {
  const S = CONFIG.stick, k = createStick(S);
  k.down(1, 300, 300); k.move(1, 700, 300);
  assert.ok(Math.abs(k.x - k.bx - S.max) < 1e-9);
  k.move(1, 700 - S.max - S.dead - 12, 300);
  assert.ok(k.vx < 0, 'less than two base widths back and the core turns');
});

test('stick: a second finger changes nothing; it takes over when the first one lifts, without a jump', () => {
  const k = createStick(CONFIG.stick);
  k.down(1, 100, 100); k.move(1, 160, 100);
  k.down(2, 900, 500); k.move(2, 900, 400);
  assert.ok(k.vx > 0.99 && k.vy === 0);
  k.up(1);
  assert.ok(k.on && k.vx === 0 && k.vy === 0 && k.bx === 900 && k.by === 400);
  k.move(2, 900, 460); assert.ok(k.vy > 0.99);
  k.up(2); assert.ok(!k.on && k.vy === 0);
});

test('the core answers within a tick, runs at full speed after 5 and stands within 5 ticks', () => {
  const s = quiet(), me = s.rt.me, x0 = me.x;
  applyAction(s, { type: 'move', x: 1, y: 0 }); run(s, 1);
  assert.ok(me.x - x0 > 2, 'the first tick already moves it');
  run(s, 4); assert.ok(me.vx > CONFIG.core.speed * 0.95);
  const x1 = me.x;
  applyAction(s, { type: 'move', x: 0, y: 0 }); run(s, 6);
  assert.equal(me.vx, 0); assert.ok(me.x - x1 < 8, `slides ${me.x - x1} px`);
});

test('diagonal is not faster, broken numbers do nothing, the frame holds the core', () => {
  const s = quiet(), me = s.rt.me;
  applyAction(s, { type: 'move', x: 1, y: 1 }); run(s, 20);
  assert.ok(Math.hypot(me.vx, me.vy) <= CONFIG.core.speed + 1e-6);
  assert.equal(applyAction(s, { type: 'move', x: NaN, y: 0 }), false);
  run(s, 300);
  assert.ok(me.x < CONFIG.field.w && me.y < CONFIG.field.h);
});

test('light: near the core it flies to it; further away it stays and goes out; at the end of the wave all of it comes home', () => {
  const s = quiet(), { me, shards } = s.rt, put = (i, x) => { Object.assign(shards[i], { alive: true, x, y: me.y, px: x, py: me.y, val: 2, born: 0, pull: 0 }); s.rt.shardTop = i + 1; };
  put(0, me.x + 80); put(1, me.x + 300);
  run(s, 60);
  assert.equal(s.light, 2); assert.ok(shards[1].alive);
  run(s, CONFIG.economy.fade * 60);
  assert.ok(!shards[1].alive); assert.equal(s.light, 2, 'left alone it is lost');
  s.rt.waveTick = s.rt.endTick - 1;
  put(0, me.x + 400); shards[0].born = s.rt.waveTick; step(s);
  assert.equal(s.phase, 'shop'); assert.equal(s.last.collected, 4);
});

test('a touch costs life, then the core is safe for a moment and the pack is thrown back; armour takes its number off', () => {
  const s = quiet(), me = s.rt.me, e = spawnAt(s, 'runner', me.x + 20, me.y), full = s.core.hp;
  step(s);
  const lost = full - s.core.hp;
  assert.ok(lost > 0 && me.safe > 0);
  run(s, 12);
  assert.equal(full - s.core.hp, lost, 'no second hit at once'); assert.ok(e.x - me.x > 60, 'thrown back');
  me.safe = 0; const a = s.core.hp; hitCore(s, 10, 'runner', 0, 0); const plain = a - s.core.hp;
  me.safe = 0; s.rt.m.armor = 2; const b = s.core.hp; hitCore(s, 10, 'runner', 0, 0);
  assert.equal(b - s.core.hp, plain - 2);
  assert.ok(s.stats.by.runner > 0);
});

test('life runs out: the run is lost; every wave starts whole', () => {
  const s = quiet(); s.wave = 9; s.core.hp = 1; s.rt.me.safe = 0;
  spawnAt(s, 'brute', s.rt.me.x, s.rt.me.y); step(s);
  assert.equal(s.phase, 'lost');
  const t = createState(1); t.core.hp = 5; beginWave(t); assert.equal(t.core.hp, t.core.maxHp);
});

test('same seed and same actions give the same wave; 3000 random actions never break the state', () => {
  const play = () => { const s = createState(4), own = { rng: 3 };
    for (let i = 0; i < 3000; i++) {
      const r = random(own);
      if (s.phase === 'shop') applyAction(s, [{ type: 'buy', i: Math.floor(r * 5) }, { type: 'reroll' }, { type: 'sell', id: 2 }, { type: 'startWave' }][Math.floor(random(own) * 4)]);
      else applyAction(s, { type: 'move', x: r * 2 - 1, y: random(own) * 2 - 1 });
      if (r < 0.01) s.light += 20;
      step(s);
      assert.ok(s.light >= 0 && s.units.length <= 6 && Number.isFinite(s.rt.me.x) && s.core.hp <= s.core.maxHp);
    }
    return serialize(s); };
  assert.equal(play(), play());
});
