// Game state. Everything a save needs is plain data on the state; the pools of a running wave live in
// `state.rt` (runtime) and are rebuilt on load. A save always holds the workshop before a wave.
import { CONFIG } from '../config.js';
import { seedRng, random } from '../engine/rng.js';
import { rollShop } from './shop.js';

export const SAVE_VERSION = 1;
export const EDGES = 'NESW';

function pool(n, make) {
  const list = new Array(n);
  for (let i = 0; i < n; i++) list[i] = make();
  return list;
}

export function createRuntime() {
  const P = CONFIG.pool;
  return {
    enemies: pool(P.enemies, () => ({ alive: false, type: 'runner', x: 0, y: 0, px: 0, py: 0, dx: 0, dy: 0,
      hp: 0, maxHp: 0, speed: 0, r: 0, edge: 0, flash: 0, spin: 0, burnt: 0, hitAt: new Int32Array(CONFIG.slots) })),
    alive: 0,          // living enemies
    top: 0,            // highest used enemy index + 1
    shards: pool(P.shards, () => ({ alive: false, x: 0, y: 0, val: 0, born: 0 })),
    shardTop: 0,
    shots: pool(P.shots, () => ({ alive: false, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, dmg: 0, life: 0 })),
    // Light walls of the tracers: a ring buffer of segments, each burns until tick `until`.
    walls: pool(P.walls, () => ({ until: 0, born: 0, x1: 0, y1: 0, x2: 0, y2: 0, dmg: 0, slot: 0 })),
    wallAt: 0,
    spawns: [],        // planned arrivals of the running wave, sorted by tick
    spawnAt: 0,
    waveTick: 0,
  };
}

/** A new unit of `type` with a seeded home position and start angle (the player sees the path before the wave). */
export function makeUnit(state, type) {
  const def = CONFIG.units[type];
  const { w, h } = CONFIG.field;
  const u = { id: state.nextId++, type, tier: 1, paid: 0, hx: 0, hy: 0, ha: 0,
    x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, ang: 0, cd: 0, oa: 0, s: 0, dir: 1, wx: 0, wy: 0, power: 1, spd: 0 };
  if (def.path === 'orbit') {
    u.ha = random(state) * Math.PI * 2; // respaceOrbit() spreads the ring evenly afterwards
  } else if (def.path === 'line') {
    // Standard axis: the first shuttle runs west–east, the next north–south, and so on in turn.
    const flat = state.units.filter(o => CONFIG.units[o.type].path === 'line' && Math.abs(Math.cos(o.ha)) > 0.7).length;
    const steep = state.units.filter(o => CONFIG.units[o.type].path === 'line').length - flat;
    u.ha = flat <= steep ? 0 : Math.PI / 2;
  } else {
    const quad = Math.floor(random(state) * 4) * Math.PI / 2;
    const lo = Math.asin(CONFIG.minSlope), hi = Math.PI / 2 - lo;
    u.ha = quad + lo + random(state) * (hi - lo);
    // Homes stay in the upper part of the field: the workshop dock covers the lower third.
    u.hx = w * (0.15 + 0.7 * random(state));
    u.hy = h * (0.16 + 0.42 * random(state));
  }
  placeAtHome(u);
  return u;
}

/** Half length of a line path: from the core along the axis to the frame. */
export function lineReach(u) {
  const def = CONFIG.units[u.type];
  const { w, h } = CONFIG.field;
  const c = Math.abs(Math.cos(u.ha)), s = Math.abs(Math.sin(u.ha));
  return Math.min(c > 1e-9 ? (w / 2 - def.r) / c : Infinity, s > 1e-9 ? (h / 2 - def.r) / s : Infinity);
}

/** Puts a unit on its start point (before every wave and in the workshop) and sets its tier values. */
export function placeAtHome(u) {
  const def = CONFIG.units[u.type];
  const { w, h } = CONFIG.field;
  u.power = CONFIG.tier.power[u.tier - 1];
  u.spd = def.speed * CONFIG.tier.speed[u.tier - 1];
  if (def.path === 'orbit') {
    u.oa = u.ha;
    u.x = w / 2 + Math.cos(u.ha) * def.orbit;
    u.y = h / 2 + Math.sin(u.ha) * def.orbit;
    u.ang = u.ha + Math.PI / 2;
  } else if (def.path === 'line') {
    // Starts at the upper end of its axis (the workshop dock covers the lower third).
    u.dir = Math.sin(u.ha) > 0 ? 1 : -1;
    u.s = -u.dir * lineReach(u);
    u.x = w / 2 + Math.cos(u.ha) * u.s;
    u.y = h / 2 + Math.sin(u.ha) * u.s;
    u.ang = u.dir > 0 ? u.ha : u.ha + Math.PI;
  } else {
    u.x = u.hx; u.y = u.hy; u.ang = u.ha;
  }
  u.vx = Math.cos(u.ang) * u.spd;
  u.vy = Math.sin(u.ang) * u.spd;
  u.px = u.wx = u.x; u.py = u.wy = u.y; u.cd = 0;
}

export function createState(seed = 1, { demo = false } = {}) {
  const state = {
    saveVersion: SAVE_VERSION,
    seed, rng: seedRng(Math.imul(seed, 0x9e3779b1) ^ 0x85ebca6b), // small seeds must not give similar runs
    phase: 'shop',           // shop | wave | won | lost
    wave: 1,
    light: CONFIG.start.light,
    core: { hp: CONFIG.core.hp, maxHp: CONFIG.core.hp },
    units: [], nextId: 1,
    shop: { offers: [], rerolls: 0, lock: -1 },
    // What the last wave brought (shown in the workshop).
    last: null,
    stats: { kills: 0, collected: 0, hitsFrom: [0, 0, 0, 0] },
    demo,
  };
  state.units.push(makeUnit(state, CONFIG.start.unit));
  rollShop(state);
  state.rt = createRuntime();
  return state;
}
