// STANDARDS §2: fuzz, determinism and long-run tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createState, step, isOver } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { CITIES } from '../src/sim/geo.js';
import { random, randInt, pick } from '../src/engine/rng.js';
import { serialize, deserialize } from '../src/sim/save-format.js';
import { DT, playBot } from './helpers.js';

const ACTION_TYPES = ['openRoute', 'closeRoute', 'buyPlane', 'assignPlane', 'addPlane', 'unassignPlane', 'sellPlane', 'nonsense'];

/** Random action on random (also invalid) targets, drawn from a separate seeded RNG. */
function randomAction(rng, state) {
  const type = pick(rng, ACTION_TYPES);
  const routeIds = state.routes.map((r) => r.id);
  const anyRoute = random(rng) < 0.85 && routeIds.length ? pick(rng, routeIds) : randInt(rng, -1, 99);
  const anyPlane = random(rng) < 0.5 && state.planes.length ? pick(rng, state.planes).id : undefined;
  const city = () => (random(rng) < 0.9 ? pick(rng, CITIES).id : 'XXX');
  return { type, a: city(), b: city(), routeId: anyRoute, planeId: anyPlane, planeType: random(rng) < 0.9 ? 'narrow' : 'jumbo' };
}

function checkInvariants(s) {
  const json = serialize(s);
  assert.ok(Number.isFinite(s.cash), 'cash is a number');
  assert.ok(Number.isFinite(s.day));
  assert.ok(s.reputation >= 0 && s.reputation <= CONFIG.reputation.max);
  for (const ap of Object.values(s.airports)) {
    for (const b of ap.waiting) assert.ok(Number.isInteger(b.n) && b.n > 0, 'waiting group count');
    assert.ok(ap.overload >= 0 && ap.overload <= CONFIG.airports.overloadGraceDays);
  }
  for (const p of s.planes) {
    const load = p.load.reduce((n, l) => n + l.n, 0);
    assert.ok(load >= 0 && load <= CONFIG.planes[p.type].seats, 'plane load within seats');
    if (p.route !== null) assert.ok(s.routes.some((r) => r.id === p.route), 'plane flies an existing route');
    assert.ok(Number.isFinite(p.t) && Number.isFinite(p.wait));
  }
  assert.deepEqual(deserialize(json), s, 'state stays serialisable');
}

test('fuzz: 2000 random actions never crash or corrupt the state', () => {
  const s = createState(2024);
  s.cash = 50_000_000; // plenty of money so that most actions actually do something
  const rng = { rng: 99 };
  for (let i = 0; i < 2000; i++) {
    const r = applyAction(s, randomAction(rng, s));
    assert.equal(typeof r.ok, 'boolean');
    if (!r.ok) assert.ok(typeof r.reason === 'string' && r.reason.length > 0);
    const ticks = randInt(rng, 0, 30);
    for (let k = 0; k < ticks; k++) step(s, DT);
    if (i % 100 === 0) checkInvariants(s);
  }
  checkInvariants(s);
});

test('determinism: same seed + same actions = same end state', () => {
  const run = () => {
    const s = createState(7);
    const rng = { rng: 3 };
    for (let i = 0; i < 400; i++) {
      applyAction(s, randomAction(rng, s));
      for (let k = 0; k < 20; k++) step(s, DT);
    }
    return serialize(s);
  };
  assert.equal(run(), run());
});

test('long run: a growing bot plays 5 full years headless in under 10 s', () => {
  const t0 = Date.now();
  const days = 5 * CONFIG.time.weeksPerYear * CONFIG.time.daysPerWeek;
  const s = playBot({ routes: [['LON', 'PAR'], ['LON', 'MAD'], ['PAR', 'ROM']], days, grow: true, premium: true, reserve: 800_000 });
  const ms = Date.now() - t0;
  assert.ok(ms < 10_000, `took ${ms} ms`);
  assert.equal(isOver(s), false, `game over: ${JSON.stringify(s.over)}`);
  assert.equal(s.unlocked.length, CONFIG.cities.list.filter(city => !city.chapterOnly).length);
  assert.ok(s.routes.length >= 10, `routes: ${s.routes.length}`);
  checkInvariants(s);
});

test('save v2 (v0.1.0) migrates: route colours become theme indices', () => {
  const s = createState(5);
  applyAction(s, { type: 'openRoute', a: 'LON', b: 'PAR' });
  const v2 = JSON.parse(serialize(s));
  v2.saveVersion = 2;
  v2.routes[0].color = '#ff6b6b';
  delete v2.routes[0].colorIndex;
  for (const ap of Object.values(v2.airports)) delete ap.overload;
  const m = deserialize(JSON.stringify(v2));
  assert.equal(m.routes[0].colorIndex, 0);
  assert.equal(m.routes[0].color, undefined);
  assert.equal(m.airports.LON.overload, 0);
});
