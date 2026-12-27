// Game state. Everything a save needs is plain data on the state; the pools of a running wave live in
// `state.rt` (runtime) and are rebuilt on load. A save always holds the shop before a wave.
import { CONFIG } from '../config.js';
import { seedRng } from '../engine/rng.js';
import { rollShop } from './shop.js';
import { recalc, value } from './mods.js';

export const SAVE_VERSION = 12;
const { w: W, h: H } = CONFIG.field;

function pool(n, make) {
  const list = new Array(n);
  for (let i = 0; i < n; i++) list[i] = make();
  return list;
}

export function createRuntime() {
  const P = CONFIG.pool;
  return {
    // The core on the field: place, speed, ticks it cannot be hit. `stick` = where the finger pulls (length 0–1).
    me: { x: W / 2, y: H / 2, px: W / 2, py: H / 2, vx: 0, vy: 0, safe: 0 },
    stick: { x: 0, y: 0 },
    enemies: pool(P.enemies, () => ({ alive: false, type: 'runner', x: 0, y: 0, px: 0, py: 0, dx: 0, dy: 0,
      hp: 0, maxHp: 0, speed: 0, r: 0, flash: 0, spin: 0, burnt: 0,
      slowUntil: 0, mode: 0, timer: 0, call: 0, kb: 0, hitAt: new Int32Array(CONFIG.slots * 2) })),
    alive: 0,          // living enemies
    top: 0,            // highest used enemy index + 1
    shards: pool(P.shards, () => ({ alive: false, x: 0, y: 0, px: 0, py: 0, val: 0, born: 0, pull: 0 })),
    shardTop: 0,
    shots: pool(P.shots, () => ({ alive: false, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, dmg: 0, life: 0, pierce: 0, last: -1, slot: 0 })),
    // Bolts of the enemies: slow, they hurt the core.
    bolts: pool(P.bolts, () => ({ alive: false, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, dmg: 0, life: 0, type: 'shooter' })),
    // Light walls of the tracers: a ring buffer of segments, each burns until tick `until`.
    walls: pool(P.walls, () => ({ until: 0, born: 0, x1: 0, y1: 0, x2: 0, y2: 0, dmg: 0, slot: 0 })),
    wallAt: 0,
    marks: pool(P.marks, () => ({ alive: false, x: 0, y: 0, type: 'runner', n: 1, at: 0, born: 0 })), // announced arrivals
    spawns: [],        // planned arrivals of the running wave, sorted by tick
    spawnAt: 0,
    waveTick: 0,
    endTick: 0,        // the wave ends here
    dropScale: 1,
    m: {},             // sums of all effects (sim/mods.js)
    gunCd: 0,          // Glutkern: ticks until the core fires again
    inset: 0,          // Gegen-Kern: the frame has moved in by this much
  };
}

/** A new unit of `type`. Its place on the field is set at the start of every wave. */
export function makeUnit(state, type) {
  const u = { id: state.nextId++, type, tier: 1, paid: 0, dealt: 0, // dealt = life it took from enemies in the last wave (shown in the shop)
    x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, ang: 0, cd: 0, oa: 0, ha: 0, dir: 1, wx: 0, wy: 0,
    power: 1, spd: 0, rate: 1, hot: false };
  equip(u, state.rt ? state.rt.m : {});
  return u;
}

/** Sets the values of a unit from its tier and the effect sums `m` (sim/mods.js). */
export function equip(u, m) {
  const def = CONFIG.units[u.type], speed = 1 + value(m, 'speed', m[`speed@${def.path}`] || 0);
  u.power = CONFIG.tier.power[u.tier - 1] * (1 + value(m, 'dmg', m[`dmg@${def.path}`] || 0));
  u.spd = def.speed * CONFIG.tier.speed[u.tier - 1] * speed;
  u.rate = speed; // unit speed: they fly faster and fire more often
}

/** Puts a weaver on its figure of eight around (cx, cy) at angle `t` (it crosses the core at a quarter turn). */
export function eightPoint(u, t, cx, cy) {
  const def = CONFIG.units[u.type];
  u.x = cx + Math.cos(t) * def.eightW;
  u.y = cy + Math.sin(2 * t) * def.eightH;
  u.ang = Math.atan2(Math.cos(2 * t) * def.eightH * 2, -Math.sin(t) * def.eightW);
}

/** Start of a wave: unit `i` of `n` stands around the core. */
export function placeUnit(u, i, n, me) {
  const def = CONFIG.units[u.type], a = -Math.PI / 2 + (i / Math.max(1, n)) * Math.PI * 2 + 0.6;
  const d = def.orbit || (def.path === 'bounce' ? 60 : 40);
  u.oa = def.path === 'eight' ? Math.PI / 2 : def.path === 'lunge' ? 0 : a;
  u.ha = u.ang = a; u.dir = 1; u.cd = 0; u.hot = false;
  u.x = me.x + Math.cos(a) * d; u.y = me.y + Math.sin(a) * d;
  if (def.path === 'lunge' || def.path === 'eight') { u.x = me.x; u.y = me.y; }
  u.vx = Math.cos(a) * u.spd; u.vy = Math.sin(a) * u.spd;
  u.px = u.wx = u.x; u.py = u.wy = u.y;
}

/** Counters of a run. `by` = damage at the core by enemy type. */
export function newStats() { return { kills: 0, collected: 0, by: {} }; }

/** Unit slots of the run (the core "Bankhaus" has fewer). */
export function slotCount(state) { return CONFIG.cores[state.kind].slots || CONFIG.slots; }

/** Puts a unit on the board: one of a kind, a second one makes it a star stronger. Returns the unit. */
export function addUnit(state, type) {
  const twin = state.units.find(u => u.type === type);
  if (twin) { twin.tier = Math.min(CONFIG.tier.max, twin.tier + 1); return twin; }
  const u = makeUnit(state, type);
  state.units.push(u);
  return u;
}

/**
 * A new run. `core` = id in CONFIG.cores, `danger` = 0–5, `intro` = the guided first run (it forgives, CONFIG.guide.ease).
 * All three are plain data on the state, so a run plays the same from its save.
 */
export function createState(seed = 1, { demo = false, core = 'prisma', danger = 0, intro = false } = {}) {
  const state = {
    saveVersion: SAVE_VERSION,
    seed, rng: seedRng(Math.imul(seed, 0x9e3779b1) ^ 0x85ebca6b), // small seeds must not give similar runs
    phase: 'shop',           // shop | wave | won | lost
    wave: 1,
    kind: core, danger, intro,
    endless: false,          // the player went on after wave 20
    booked: false,           // the end of this run is counted in the lasting progress (sim/meta.js)
    light: CONFIG.start.light,
    core: { hp: CONFIG.values.hp.base, maxHp: CONFIG.values.hp.base },
    units: [], nextId: 1,
    items: [],               // ids of the items bought, in order
    shop: { offers: [], rerolls: 0 },
    last: null,              // what the last wave brought (shown in the shop)
    stats: newStats(),
    demo,
  };
  state.rt = createRuntime();
  recalc(state);
  for (const type of CONFIG.cores[core].start || [CONFIG.start.unit]) addUnit(state, type);
  recalc(state);
  rollShop(state);
  return state;
}
