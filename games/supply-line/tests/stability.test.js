// STANDARDS §2/§5: fuzzing, determinism, save backup, robust loop, colours only in theme.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createState, step, SAVE_VERSION } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { getNetwork } from '../src/sim/network.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { random, randInt, pick } from '../src/engine/rng.js';
import { createLoop } from '../src/engine/loop.js';
import { THEME } from '../src/theme.js';
import { DT } from './helpers.js';

const BUILD_TYPES = [...Object.keys(CONFIG.buildings), 'unknown'];
const NODES = [...Object.keys(CONFIG.tech.nodes), 'unknown'];
const MODES = [...CONFIG.targetModes, 'random'];

/** One random player action, drawn from a separate seeded RNG ("driver"). */
function randomAction(drv, s) {
  const map = s.world;
  const anyId = () => (s.buildings.length && random(drv) < 0.9 ? pick(drv, s.buildings).id : randInt(drv, -5, 999));
  switch (randInt(drv, 0, 9)) {
    case 0: case 1: case 2:
      return { type: 'build', building: pick(drv, BUILD_TYPES), col: randInt(drv, -2, map.cols + 1), row: randInt(drv, -2, map.rows + 1) };
    case 3: return random(drv) < 0.5
      ? { type: 'demolish', id: anyId() }
      : { type: 'demolish', col: randInt(drv, -1, map.cols), row: randInt(drv, -1, map.rows) };
    case 4: return { type: 'startWave' };
    case 5: return { type: 'setTarget', id: anyId(), mode: pick(drv, MODES) };
    case 6: {
      const r = random(drv);
      if (r < 0.4) return { type: 'setPriority', id: anyId(), high: random(drv) < 0.5 };
      if (r < 0.7) return { type: 'pauseLab', id: anyId(), on: random(drv) < 0.5 }; // SL-018
      return { type: 'setService', id: anyId(), mode: pick(drv, ['rapid', 'save', 'unknown']) }; // SL-014
    }
    case 7: return { type: 'research', node: pick(drv, NODES) };
    case 8: return { type: 'upgradeTower', id: anyId(), path: randInt(drv, -1, 2) };
    default: return { type: 'upgradeDepot', id: anyId() };
  }
}

function checkInvariants(s, where) {
  assert.ok(s.gold >= 0, `${where}: gold ${s.gold}`);
  assert.ok(s.lives >= 0, `${where}: lives ${s.lives}`);
  assert.ok(s.fp >= 0, `${where}: fp ${s.fp}`);
  for (const b of s.buildings) {
    for (const bag of [b.input, b.output, b.store, b.incoming]) {
      if (!bag) continue;
      for (const [g, n] of Object.entries(bag)) assert.ok(n >= 0, `${where}: ${b.type}#${b.id} ${g}=${n}`);
    }
  }
  // No NaN / Infinity anywhere in the state.
  const walk = (v, path) => {
    if (typeof v === 'number') assert.ok(Number.isFinite(v), `${where}: ${path} = ${v}`);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
  };
  walk(s, 'state');
}

/** Plays `count` random actions with random amounts of simulation in between. */
function fuzz(seed, count, mapId = CONFIG.defaultMap) {
  const s = createState(seed, mapId);
  s.gold = 1500; // enough to build a lot, so the actions actually change things
  s.fp = 300;
  const drv = { rng: seed * 7919 + 1 };
  for (let i = 0; i < count; i++) {
    const r = applyAction(s, randomAction(drv, s));
    assert.equal(typeof r.ok, 'boolean');
    if (!r.ok) assert.equal(typeof r.reason, 'string');
    const ticks = randInt(drv, 0, 12);
    for (let t = 0; t < ticks; t++) step(s, DT);
    if (i % 250 === 0) {
      checkInvariants(s, `action ${i}`);
      // A resumed game must respond to the same next action and simulation ticks.
      const uninterrupted = structuredClone(s);
      const resumed = deserialize(serialize(s));
      const next = randomAction({ rng: drv.rng }, uninterrupted);
      assert.deepEqual(applyAction(resumed, next), applyAction(uninterrupted, next), `${mapId}: action ${i} after loading`);
      for (let tick = 0; tick < 20; tick++) { step(uninterrupted, DT); step(resumed, DT); }
      assert.deepEqual(JSON.parse(serialize(resumed)), JSON.parse(serialize(uninterrupted)), `${mapId}: action ${i} continuation`);
    }
  }
  checkInvariants(s, 'end');
  return s;
}

test('fuzz: 2,000 random actions – no crash, no negatives, no NaN, still serialisable', () => {
  for (const seed of [1, 2]) {
    const s = fuzz(seed, 2000);
    const back = deserialize(serialize(s));
    assert.deepEqual(back, JSON.parse(serialize(s)));
    for (let i = 0; i < 100; i++) step(back, DT); // a restored fuzz state keeps running
  }
});

test('fuzz on every map: 1,000 random actions keep the invariants', () => {
  for (const mapId of Object.keys(CONFIG.maps)) {
    const s = fuzz(5, 1000, mapId);
    assert.equal(s.mapId, mapId);
    const back = deserialize(serialize(s));
    assert.deepEqual(back, JSON.parse(serialize(s)), `${mapId}: save round trip`);
    // Loading must preserve the subsequent simulation, not just the JSON shape.
    for (let i = 0; i < 100; i++) { step(s, DT); step(back, DT); }
    checkInvariants(back, `${mapId}: after loading`);
    assert.deepEqual(JSON.parse(serialize(back)), JSON.parse(serialize(s)), `${mapId}: continuation after loading`);
  }
});

test('every supported save version has a migration path and remains playable', () => {
  // Version labels on a current-shaped state exercise every migration entry point.
  // Historical schemas are covered by the dedicated migration tests, not simulated here.
  for (let version = 1; version <= SAVE_VERSION; version++) {
    const old = createState(17);
    old.saveVersion = version;
    const back = deserialize(JSON.stringify(old));
    assert.equal(back.saveVersion, SAVE_VERSION, `version ${version}`);
    assert.equal(back.seed, 17, `version ${version}: seed`);
    for (let tick = 0; tick < 100; tick++) step(back, DT);
    checkInvariants(back, `version ${version}`);
    assert.deepEqual(deserialize(serialize(back)), JSON.parse(serialize(back)), `version ${version}: round trip`);
  }
});

test('historical starting and built-network saves migrate and keep running', () => {
  const fixtures = JSON.parse(readFileSync(new URL('./historical-saves.json', import.meta.url), 'utf8'));
  assert.deepEqual(fixtures.map((f) => f.version), Array.from({ length: SAVE_VERSION }, (_, i) => i + 1));
  for (const { version, state, progressed, later } of fixtures) {
    if (version > 1) {
      for (const type of ['depot', 'sawmill', 'boltshop', 'crossbow']) {
        assert.ok(progressed.buildings.some(b => b.type === type), `version ${version}: built ${type}`);
      }
      assert.equal(progressed.phase, 'wave', `version ${version}: a running wave`);
      assert.ok(progressed.enemies.length > 0, `version ${version}: enemies in flight`);
      assert.ok(progressed.carriers.length > 0, `version ${version}: deliveries in flight`);
    }
    if (version > 1) assert.ok(later.wave >= 4 && later.phase === 'wave', `version ${version}: later wave`);
    for (const sample of [state, progressed, later]) {
      assert.equal(sample.saveVersion, version);
      const back = deserialize(JSON.stringify(sample));
      assert.equal(back.saveVersion, SAVE_VERSION, `version ${version}`);
      assert.equal(back.seed, 17, `version ${version}: seed`);
      if (version > 1) {
        assert.deepEqual(back.buildings.map(b => b.type), sample.buildings.map(b => b.type), `version ${version}: buildings`);
        // Save the live wave, not merely its phase and the static network.
        for (const enemy of sample.enemies) {
          const loaded = back.enemies.find(e => e.id === enemy.id);
          assert.ok(loaded, `version ${version}: enemy ${enemy.id} survives migration`);
          for (const key of ['type', 'hp', 'pos']) assert.equal(loaded[key], enemy[key], `version ${version}: enemy ${enemy.id} ${key}`);
        }
        for (const carrier of sample.carriers) {
          const loaded = back.carriers.find(c => c.id === carrier.id);
          assert.ok(loaded, `version ${version}: carrier ${carrier.id} survives migration`);
          for (const key of ['good', 'to', 'd']) assert.equal(loaded[key], carrier[key], `version ${version}: carrier ${carrier.id} ${key}`);
        }
      }
      for (let tick = 0; tick < 100; tick++) step(back, DT);
      checkInvariants(back, `historical version ${version}`);
      const resumed = deserialize(serialize(back));
      assert.deepEqual(resumed, JSON.parse(serialize(back)), `version ${version}: round trip`);
      for (let tick = 0; tick < 100; tick++) { step(back, DT); step(resumed, DT); }
      assert.deepEqual(JSON.parse(serialize(resumed)), JSON.parse(serialize(back)), `version ${version}: continuation after loading`);
    }
  }
});

test('a cableway built by the historical version 35 is removed when loading', () => {
  const fixtures = JSON.parse(readFileSync(new URL('./historical-saves.json', import.meta.url), 'utf8'));
  const old = fixtures.find(f => f.version === 35).special;
  const cable = old.buildings.find(b => b.type === 'cableway');
  assert.ok(cable, 'the original game built the cableway');
  assert.equal(old.mapId, 'nordlager');
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.mapId, old.mapId);
  assert.equal(back.buildings.some(b => b.type === 'cableway'), false);
  assert.equal(back.gold, old.gold + Math.floor(cable.invested * CONFIG.economy.refundRate));
  assert.equal(back.saveVersion, SAVE_VERSION);
  for (let tick = 0; tick < 100; tick++) step(back, DT);
  checkInvariants(back, 'historical cableway');
  assert.deepEqual(deserialize(serialize(back)), JSON.parse(serialize(back)));
});

test('endless headquarters upgrades survive historical save migrations and continued play', () => {
  const fixtures = JSON.parse(readFileSync(new URL('./historical-saves.json', import.meta.url), 'utf8'));
  // These are synthetic upgraded HQs in real historical saves: the generic fixtures only build level I.
  for (const { version, later } of fixtures.filter(f => f.version >= 31)) {
    for (const level of [4, 5]) {
      const old = structuredClone(later);
      old.endless = true;
      const hq = old.buildings.find(b => b.type === 'hq');
      hq.level = level;
      hq.store.bolts = 37;
      const back = deserialize(JSON.stringify(old));
      const loaded = back.buildings.find(b => b.id === hq.id);
      assert.equal(loaded.level, level, `v${version}: HQ level`);
      assert.equal(loaded.store.bolts, 37, `v${version}: stored ammunition`);
      for (let tick = 0; tick < 100; tick++) step(back, DT);
      checkInvariants(back, `v${version}: HQ ${level}`);
      const resumed = deserialize(serialize(back));
      for (let tick = 0; tick < 100; tick++) { step(back, DT); step(resumed, DT); }
      assert.deepEqual(JSON.parse(serialize(resumed)), JSON.parse(serialize(back)), `v${version}: HQ ${level} continuation`);
    }
  }
});

test('HQ IV and V actually built by save-v31 game code survive migration', () => {
  const { stages } = JSON.parse(readFileSync(new URL('./historical-hq.json', import.meta.url), 'utf8'));
  assert.equal(stages.length, 2);
  for (const [index, old] of stages.entries()) {
    const hq = old.buildings.find(b => b.type === 'hq');
    assert.equal(old.saveVersion, 31);
    assert.equal(hq.level, index + 4);
    const back = deserialize(JSON.stringify(old));
    const loaded = back.buildings.find(b => b.id === hq.id);
    assert.equal(back.saveVersion, SAVE_VERSION);
    assert.equal(loaded.level, hq.level);
    assert.equal(loaded.invested, hq.invested);
    assert.equal(loaded.store.bolts, hq.store.bolts);
    assert.equal(back.gold, old.gold);
    for (let tick = 0; tick < 100; tick++) step(back, DT);
    checkInvariants(back, `historical HQ ${hq.level}`);
    const resumed = deserialize(serialize(back));
    for (let tick = 0; tick < 100; tick++) { step(back, DT); step(resumed, DT); }
    assert.deepEqual(JSON.parse(serialize(resumed)), JSON.parse(serialize(back)));
  }
});

test('historical outpost stocks and live deliveries survive loading', () => {
  const { samples } = JSON.parse(readFileSync(new URL('./historical-outpost.json', import.meta.url), 'utf8'));
  assert.equal(samples.length, 2);
  assert.ok(samples[0].carriers.length, 'the first sample has a delivery in flight');
  assert.ok(samples[1].buildings.find(b => b.outpost).store.wood > 0, 'the second sample has produced stock');
  for (const old of samples) {
    assert.equal(old.saveVersion, 22);
    assert.equal(old.mapId, 'vorposten');
    const back = deserialize(JSON.stringify(old));
    assert.equal(back.saveVersion, SAVE_VERSION);
    for (const before of old.buildings.filter(b => b.type === 'hq')) {
      const after = back.buildings.find(b => b.id === before.id);
      assert.equal(Boolean(after.outpost), Boolean(before.outpost));
      for (const [good, amount] of Object.entries(before.store)) {
        assert.equal(after.store[good], amount, `${before.outpost ? 'outpost' : 'HQ'} ${good}`);
      }
    }
    for (const before of old.carriers) {
      const after = back.carriers.find(c => c.id === before.id);
      assert.ok(after, `delivery ${before.id} survives`);
      for (const key of ['good', 'to', 'd']) assert.equal(after[key], before[key], `delivery ${before.id} ${key}`);
    }
    for (let tick = 0; tick < 100; tick++) step(back, DT);
    checkInvariants(back, 'historical outpost');
    const resumed = deserialize(serialize(back));
    for (let tick = 0; tick < 100; tick++) { step(back, DT); step(resumed, DT); }
    assert.deepEqual(JSON.parse(serialize(resumed)), JSON.parse(serialize(back)));
  }
});

test('a historical connected outpost continues a cross-network coal delivery', () => {
  const { sample: old } = JSON.parse(readFileSync(new URL('./historical-linked-outpost.json', import.meta.url), 'utf8'));
  const hq = old.buildings.find(b => b.type === 'hq' && !b.outpost);
  const outpost = old.buildings.find(b => b.outpost);
  const smelter = old.buildings.find(b => b.type === 'smelter');
  const carrier = old.carriers.find(c => c.good === 'coal' && c.to === smelter.id && c.pts.length >= 10);
  assert.equal(old.saveVersion, 22);
  assert.ok(carrier && carrier.d > 1, 'historical coal is already travelling over the linked network');
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.ok(getNetwork(back).route(hq.id, outpost.id), 'the two HQs stay connected');
  const loaded = back.carriers.find(c => c.id === carrier.id);
  assert.ok(loaded, 'the historical carrier is retained');
  for (const key of ['good', 'to', 'd', 'len']) assert.equal(loaded[key], carrier[key]);
  assert.deepEqual(loaded.pts, carrier.pts);
  for (const before of [hq, outpost]) {
    const after = back.buildings.find(b => b.id === before.id);
    for (const [good, amount] of Object.entries(before.store)) assert.equal(after.store[good], amount);
  }
  const resumed = deserialize(serialize(back));
  for (let tick = 0; tick < 400; tick++) { step(back, DT); step(resumed, DT); }
  checkInvariants(back, 'historical linked outpost');
  assert.deepEqual(JSON.parse(serialize(resumed)), JSON.parse(serialize(back)));
  assert.equal(back.carriers.some(c => c.id === carrier.id), false, 'the coal carrier finishes its trip');
  assert.ok((back.buildings.find(b => b.id === smelter.id).used.coal ?? 0) > (smelter.used.coal ?? 0), 'coal reaches and feeds the smelter');
});

test('historically depleted resource fields stay depleted after migration and reload', () => {
  const { index, initial, partial, empty } = JSON.parse(readFileSync(new URL('./historical-reserve.json', import.meta.url), 'utf8'));
  assert.equal(initial, 100);
  assert.ok(partial.reserves[index] > 0 && partial.reserves[index] < initial);
  assert.equal(empty.reserves[index], 0, 'the historical game exhausted the field');
  for (const old of [partial, empty]) {
    assert.equal(old.saveVersion, 41);
    assert.equal(old.mapId, 'ausgeschoepft');
    const back = deserialize(JSON.stringify(old));
    assert.equal(back.saveVersion, SAVE_VERSION);
    assert.deepEqual(back.reserves, old.reserves, 'all field reserves are preserved');
    const saw = back.buildings.find(b => b.type === 'sawmill' && b.col === 13 && b.row === 8);
    assert.ok(saw, 'the historical extractor remains');
    const resumed = deserialize(serialize(back));
    for (let tick = 0; tick < 200; tick++) { step(back, DT); step(resumed, DT); }
    checkInvariants(back, 'historical reserve');
    assert.deepEqual(JSON.parse(serialize(resumed)), JSON.parse(serialize(back)));
    if (old === empty) {
      assert.equal(back.reserves[index], 0);
      const made = saw.made.wood ?? 0; // The final unit may already be in production when the reserve hits zero.
      for (let tick = 0; tick < 200; tick++) step(back, DT);
      assert.equal(saw.made.wood ?? 0, made, 'an exhausted field produces no more wood');
    }
  }
});

test('a real v40 Ausgeschöpft match restarts on the new map while preserving its chosen settings', () => {
  const { sample: old } = JSON.parse(readFileSync(new URL('./historical-old-pit.json', import.meta.url), 'utf8'));
  assert.equal(old.saveVersion, 40);
  assert.equal(old.mapId, 'ausgeschoepft');
  assert.equal(old.wave, 4);
  assert.ok(old.buildings.some(b => b.type === 'sawmill'));
  const back = deserialize(JSON.stringify(old));
  assert.equal(back.saveVersion, SAVE_VERSION);
  assert.deepEqual([back.mapId, back.seed, back.difficulty, back.rules, back.modifiers],
    [old.mapId, old.seed, old.difficulty, old.rules, old.modifiers]);
  assert.equal(back.wave, 0, 'the old map intentionally restarts after its layout changes');
  assert.equal(back.buildings.some(b => b.type === 'sawmill'), false);
  const fresh = createState(old.seed, old.mapId, old.difficulty, old.rules, old.modifiers);
  assert.deepEqual(back.reserves, fresh.reserves, 'the new field layout starts with fresh reserves');
  for (let tick = 0; tick < 100; tick++) step(back, DT);
  checkInvariants(back, 'historical v40 pit restart');
  const resumed = deserialize(serialize(back));
  for (let tick = 0; tick < 100; tick++) { step(back, DT); step(resumed, DT); }
  assert.deepEqual(JSON.parse(serialize(resumed)), JSON.parse(serialize(back)));
});

test('determinism: same seed + same actions = same final state', () => {
  const a = fuzz(42, 600);
  const b = fuzz(42, 600);
  assert.equal(serialize(a), serialize(b));
  const c = fuzz(43, 600);
  assert.notEqual(serialize(a), serialize(c));
});

test('save: broken main save falls back to the backup slot', async () => {
  const store = new Map();
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };
  try {
    const { createSaver } = await import('../src/engine/save.js');
    const saver = createSaver('test');
    const s1 = createState(1);
    saver.save(s1);
    const s2 = createState(1);
    s2.gold = 777;
    saver.save(s2);
    assert.equal(saver.load().gold, 777);
    store.set('test:save', '{kaputt');
    const restored = saver.load();
    assert.equal(restored.gold, s1.gold, 'backup = previous save');
    store.clear();
    assert.equal(saver.load(), null);
  } finally {
    delete globalThis.window;
  }
});

test('loop: an exception goes to onError and the loop keeps running', () => {
  const frames = [];
  globalThis.requestAnimationFrame = (fn) => { frames.push(fn); return frames.length; };
  globalThis.cancelAnimationFrame = () => {};
  const perf = globalThis.performance;
  try {
    const errors = [];
    let updates = 0;
    const loop = createLoop({
      tickRate: 20,
      getSpeed: () => 1,
      update: () => { updates++; if (updates === 1) throw new Error('boom'); },
      render: () => {},
      onError: (e) => errors.push(e.message),
    });
    loop.start();
    let t = perf.now();
    for (let i = 0; i < 5; i++) { t += 100; frames.shift()(t); }
    assert.deepEqual(errors, ['boom']);
    assert.ok(updates > 1, 'kept updating after the error');
    loop.stop();
  } finally {
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  }
});

test('colours live only in theme.js (STANDARDS §5)', () => {
  const colour = /#[0-9a-fA-F]{3,8}\b|rgba?\(/;
  const files = [
    ...readdirSync(new URL('../src/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `../src/${f}`),
    ...readdirSync(new URL('../src/sim/', import.meta.url)).map((f) => `../src/sim/${f}`),
    ...readdirSync(new URL('../src/engine/', import.meta.url)).map((f) => `../src/engine/${f}`),
    '../style.css',
  ].filter((f) => !f.endsWith('theme.js'));
  for (const f of files) {
    const text = readFileSync(new URL(f, import.meta.url), 'utf8');
    const line = text.split('\n').find((l) => colour.test(l));
    assert.equal(line, undefined, `${f} contains a colour literal: ${line}`);
  }
  // index.html boot colour must match the theme background.
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes(THEME.bg), 'index.html boot colour = THEME.bg');
});
