// STANDARDS §2: fuzz test, determinism, long run, entity caps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { random, randInt, pick } from '../src/engine/rng.js';
import { DT, playGame, solidBot } from './helpers.js';

function assertSane(s, where) {
  assert.ok(s.gold >= 0, `${where}: gold < 0`);
  assert.ok(s.castle.hp >= 0, `${where}: castle hp < 0`);
  const walk = (v, path) => {
    if (typeof v === 'number') assert.ok(Number.isFinite(v), `${where}: ${path} = ${v}`);
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], `${path}.${k}`);
  };
  walk(s, 'state');
  assert.ok(s.enemies.length <= CONFIG.limits.enemies);
  assert.ok(s.projectiles.length <= CONFIG.limits.projectiles);
  assert.ok(s.fx.length <= CONFIG.limits.fx);
}

test('fuzz: 2000 random actions never crash or break invariants', () => {
  const fuzz = { rng: 12345 }; // separate RNG for choosing actions
  let s = createState(77);
  const types = Object.keys(CONFIG.buildings);
  for (let i = 0; i < 2000; i++) {
    const r = random(fuzz);
    let action;
    if (r < 0.35) action = { type: 'build', slot: randInt(fuzz, -2, s.slots.length + 2), building: pick(fuzz, [...types, 'castle', undefined, '__proto__']) };
    else if (r < 0.45) action = { type: 'rebuild', slot: randInt(fuzz, -1, s.slots.length) };
    else if (r < 0.55) action = { type: 'startNight' };
    else if (r < 0.7) action = { type: 'place', building: 'fireTrap', x: randInt(fuzz, -900, 900), y: pick(fuzz, [randInt(fuzz, -900, 900), NaN, Infinity]) };
    else if (r < 0.75) action = pick(fuzz, [null, {}, { type: 'nope' }, { type: 'build' }, 7]);
    else action = { type: '__tick', n: randInt(fuzz, 1, 120) };

    if (action?.type === '__tick') {
      for (let k = 0; k < action.n; k++) step(s, DT);
    } else {
      const res = applyAction(s, action);
      assert.equal(typeof res.ok, 'boolean');
      if (!res.ok) assert.equal(typeof res.reason, 'string');
    }
    assertSane(s, `step ${i}`);
    if (i % 100 === 0) assert.deepEqual(deserialize(serialize(s)), s);
    if (s.phase === 'won' || s.phase === 'lost') s = createState(1000 + i);
  }
});

test('determinism: same seed + same actions -> same end state', () => {
  const run = () => {
    const s = createState(2024);
    playGame(s, solidBot);
    return serialize(s);
  };
  assert.equal(run(), run());
});

test('long run: a full game headless in well under 10 s', () => {
  const t0 = performance.now();
  const s = createState(31);
  const r = playGame(s, solidBot);
  const ms = performance.now() - t0;
  assert.ok(['won', 'lost'].includes(r.phase));
  assert.ok(ms < 10000, `took ${ms} ms`);
  assertSane(s, 'end');
});

test('entity caps hold under a flood of enemies', () => {
  const s = createState(3);
  s.wave.queue = Array.from({ length: CONFIG.limits.enemies * 2 }, () => ({ t: 0, pathId: 0, type: 'raider' }));
  s.castle.hp = s.castle.maxHp = 1e9;
  for (const slot of s.slots) if (slot.kind === 'build') { s.gold += 100; applyAction(s, { type: 'build', slot: slot.id, building: 'archer' }); }
  applyAction(s, { type: 'startNight' });
  for (let i = 0; i < 20 / DT; i++) { step(s, DT); assertSane(s, `tick ${i}`); }
});

test('save: broken main save falls back to the backup slot', async () => {
  const store = new Map();
  globalThis.window = { localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  } };
  try {
    const { createSaver } = await import('../src/engine/save.js');
    const saver = createSaver('nk-test');
    const a = createState(1);
    saver.save(a);
    const b = createState(2);
    saver.save(b); // a moves to the backup slot
    assert.equal(saver.load().seed, 2);
    store.set('nk-test:save', '{kaputt');
    assert.equal(saver.load().seed, 1);
  } finally {
    delete globalThis.window;
  }
});
