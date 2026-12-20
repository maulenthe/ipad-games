// Game state. Everything a save needs is plain data on the state; the pools of a running wave live in
// `state.rt` (runtime) and are rebuilt on load. A save always holds the workshop before a wave.
import { CONFIG } from '../config.js';
import { seedRng, random } from '../engine/rng.js';
import { rollShop } from './shop.js';
import { recalc } from './mods.js';

export const SAVE_VERSION = 8;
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
      hp: 0, maxHp: 0, speed: 0, r: 0, edge: 0, flash: 0, spin: 0, burnt: 0,
      slowUntil: 0, mode: 0, timer: 0, charges: 0, struck: false, stuck: 0, detour: false,
      leap: false, par: -1, carry: 0, ring: 0, seg: 0, kb: 0, hitAt: new Int32Array(CONFIG.slots * 2) })),
    alive: 0,          // living enemies
    top: 0,            // highest used enemy index + 1
    shards: pool(P.shards, () => ({ alive: false, x: 0, y: 0, val: 0, born: 0 })),
    shardTop: 0,
    shots: pool(P.shots, () => ({ alive: false, x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, dmg: 0, life: 0, pierce: 0, bounces: 0, last: -1 })),
    // Light walls of the tracers: a ring buffer of segments, each burns until tick `until`.
    walls: pool(P.walls, () => ({ until: 0, born: 0, x1: 0, y1: 0, x2: 0, y2: 0, dmg: 0, slot: 0 })),
    wallAt: 0,
    spawns: [],        // planned arrivals of the running wave, sorted by tick
    spawnAt: 0,
    waveTick: 0,
    dropScale: 1,
    m: {},             // effect deltas from modules, perks and sets (sim/mods.js)
    shield: 0,         // core hits the shield still takes this wave
    gunCd: 0,          // Glutkern: ticks until the core fires again
    bounces: 0,        // bounces this wave (dynamo)
    lightMul: 1,       // wager: light from this wave counts more …
    lightBank: 0,      // … fractions wait here
    inset: 0,          // Gegen-Kern: the frame has moved in by this much
    jams: new Float32Array(24), jamN: 0,        // where the Störer stand (x/y pairs) …
    jammed: new Uint8Array(CONFIG.slots),      // … and which units they slow right now
    stacks: new Uint8Array(CONFIG.slots),      // module "Aufladung": bounces since the last blow, per unit
    focus: CONFIG.focus.max,                   // stores for flicks (fractions fill up)
    held: -1, heldFor: 0,                      // id of the unit the finger holds · ticks it has held it
    pace: 1, clock: 0,                         // share of real time the wave runs at · fraction of the next sim tick
    pulseCd: 0,                                // ticks until the core pulse is ready again
  };
}

/** A new unit of `type` with a seeded home position and start angle (the player sees the path before the wave). */
export function makeUnit(state, type) {
  const def = CONFIG.units[type];
  const { w, h } = CONFIG.field;
  const u = { id: state.nextId++, type, tier: 1, copies: 1, paid: 0, hx: 0, hy: 0, ha: 0,
    x: 0, y: 0, px: 0, py: 0, vx: 0, vy: 0, ang: 0, cd: 0, oa: 0, s: 0, dir: 1, wx: 0, wy: 0, power: 1, spd: 0, hot: false, bank: 0,
    shotMul: 1, burnMul: 1, rate: 1, orbit: 0, boost: 0, kick: 0 };
  equip(u, state.rt ? state.rt.m : {});
  if (def.path === 'orbit') {
    u.ha = random(state) * Math.PI * 2; // respaceOrbit() spreads the ring evenly afterwards
  } else if (def.path === 'line') {
    // Standard axis: the first shuttle runs west–east, the next north–south, and so on in turn.
    // Lancers take the two diagonals of the field the same way.
    const same = state.units.filter(o => o.type === type);
    const diag = Math.atan2(h, w);
    const pair = def.diagonal ? [diag, Math.PI - diag] : [0, Math.PI / 2];
    const onFirst = same.filter(o => Math.abs(o.ha - pair[0]) < 1e-9).length;
    u.ha = onFirst <= same.length - onFirst ? pair[0] : pair[1];

  } else {
    const quad = Math.floor(random(state) * 4) * Math.PI / 2;
    const lo = Math.asin(CONFIG.minSlope), hi = Math.PI / 2 - lo;
    u.ha = quad + lo + random(state) * (hi - lo);
    // Homes stay in the upper part of the field: the workshop dock covers the lower third.
    u.hx = w * (0.15 + 0.7 * random(state));
    u.hy = h * (0.16 + 0.42 * random(state));
    // Never inside the inner ring by chance (the player may put a unit there with the Leitstand).
    const d = Math.hypot(u.hx - w / 2, u.hy - h / 2), keep = CONFIG.innerRing + 40;
    if (d < keep) { u.hx = w / 2 + ((u.hx - w / 2) / (d || 1)) * keep; u.hy = Math.max(h * 0.1, h / 2 + ((u.hy - h / 2) / (d || 1)) * keep); }
  }
  if (def.path === 'eight') u.ha = 0; // the eight lies west–east until the player turns it
  placeAtHome(u);
  return u;
}

/**
 * Puts a weaver on its figure of eight at angle `t` (it crosses the core at a quarter turn).
 * The eight lies along the home angle `u.ha` of the unit: 0 = west–east (Leitstand turns it).
 */
export function eightPoint(u, t) {
  const def = CONFIG.units[u.type];
  const { w, h } = CONFIG.field;
  const ex = Math.cos(t) * def.eightW, ey = Math.sin(t) * Math.cos(t) * def.eightH * 2;
  const c = Math.cos(u.ha), s = Math.sin(u.ha);
  u.x = w / 2 + ex * c - ey * s;
  u.y = h / 2 + ex * s + ey * c;
  u.ang = Math.atan2(Math.cos(2 * t) * def.eightH * 2, -Math.sin(t) * def.eightW) + u.ha;
}

/** Half length of a line path: from the core along the axis to the frame. */
export function lineReach(u, inset = 0) {
  const def = CONFIG.units[u.type];
  const { w, h } = CONFIG.field;
  const c = Math.abs(Math.cos(u.ha)), s = Math.abs(Math.sin(u.ha));
  return Math.min(c > 1e-9 ? (w / 2 - def.r - inset) / c : Infinity, s > 1e-9 ? (h / 2 - def.r - inset) / s : Infinity);
}

/** Sets the values of a unit from its tier and the effect table `m` (sim/mods.js). */
export function equip(u, m) {
  const def = CONFIG.units[u.type];
  // Deltas for all units, for the kind of path (cores) and for every keyword of the unit add up.
  let dmg = 1 + (m['dmg.all'] || 0) + (m[`dmg@${def.path}`] || 0), spd = 1 + (m['speed.all'] || 0) + (m[`speed@${def.path}`] || 0);
  for (const tag of def.tags) { dmg += m[`dmg.${tag}`] || 0; spd += m[`speed.${tag}`] || 0; }
  u.power = CONFIG.tier.power[u.tier - 1] * Math.max(0.1, dmg);
  u.spd = def.speed * CONFIG.tier.speed[u.tier - 1] * Math.max(0.2, spd);
  u.shotMul = Math.max(0.1, 1 + (m.shot || 0));
  u.burnMul = Math.max(0.1, 1 + (m.burn || 0));
  u.rate = Math.max(0.2, 1 + (m.rate || 0));
  u.orbit = def.orbit ? def.orbit * Math.min(1.8, Math.max(0.5, 1 + (m.orbitR || 0))) : 0;
}

/** Puts a unit on its start point (before every wave and in the workshop). */
export function placeAtHome(u) {
  const def = CONFIG.units[u.type];
  const { w, h } = CONFIG.field;
  u.dir = 1;
  if (def.path === 'orbit') {
    u.oa = u.ha;
    u.x = w / 2 + Math.cos(u.ha) * u.orbit;
    u.y = h / 2 + Math.sin(u.ha) * u.orbit;
    u.ang = u.ha + Math.PI / 2;
  } else if (def.path === 'line') {
    // Starts at the upper end of its axis (the workshop dock covers the lower third).
    u.dir = Math.sin(u.ha) > 0 ? 1 : -1;
    u.s = -u.dir * lineReach(u);
    u.x = w / 2 + Math.cos(u.ha) * u.s;
    u.y = h / 2 + Math.sin(u.ha) * u.s;
    u.ang = u.dir > 0 ? u.ha : u.ha + Math.PI;
  } else if (def.path === 'eight') {
    u.oa = 0;
    eightPoint(u, 0);
  } else {
    u.x = u.hx; u.y = u.hy; u.ang = u.ha;
  }
  u.vx = Math.cos(u.ang) * u.spd;
  u.vy = Math.sin(u.ang) * u.spd;
  u.px = u.wx = u.x; u.py = u.wy = u.y; u.cd = 0; u.hot = false; u.bank = 0; u.boost = 0; u.kick = 0;
}

/** Counters of a run. `leak` = damage at the core by the section of the frame the enemy came from, `by` = by enemy type. */
export function newStats() {
  return { kills: 0, collected: 0, hitsFrom: [0, 0, 0, 0], leak: new Array(4 * CONFIG.leakParts).fill(0), by: {}, flicks: 0 };
}

/** The first run opens its parts one by one: `what` is a key of CONFIG.intro. Every later run has everything. */
export function unlocked(state, what) {
  return !state.intro || state.wave >= CONFIG.intro[what];
}

/** Unit slots of the run (the core "Bankhaus" has fewer). */
export function slotCount(state) { return CONFIG.cores[state.kind].slots || CONFIG.slots; }

/**
 * A new run. `core` = id in CONFIG.cores, `danger` = 0–5, `archive` = lasting boni bought in the archive (id -> level).
 * All three are plain data on the state, so a run plays the same from its save.
 */
export function createState(seed = 1, { demo = false, core = 'prisma', danger = 0, archive = {}, intro = false } = {}) {
  const state = {
    saveVersion: SAVE_VERSION,
    seed, rng: seedRng(Math.imul(seed, 0x9e3779b1) ^ 0x85ebca6b), // small seeds must not give similar runs
    phase: 'shop',           // shop | wave | level | won | lost
    wave: 1,
    kind: core, danger, archive: { ...archive },
    intro,                   // the first run ever: parts of the game open wave by wave (CONFIG.intro)
    endless: false,          // the player went on after wave 20
    banked: 0,               // core splinters this run has already paid into the archive (sim/meta.js)
    light: CONFIG.start.light,
    core: { hp: CONFIG.core.hp, maxHp: CONFIG.core.hp },
    units: [], nextId: 1,
    modules: [],             // { id, paid, value } – value only for the stock
    perks: {},               // level-up cards taken: id -> count
    xp: 0, level: 0, picks: 0, cards: [],
    loans: [],               // waves left to pay, one entry per loan
    tree: {},                // skill tree: node id -> level
    bands: [],               // mirror walls: { x, y, a } with the angle in steps of CONFIG.band.step
    wager: false,
    revived: false,          // module "Letztes Licht" has saved the core once
    shop: { offers: [], rerolls: 0, lock: -1 },
    // What the last wave brought (shown in the workshop).
    last: null,
    stats: newStats(),
    demo,
  };
  state.rt = createRuntime();
  recalc(state);
  state.light += state.rt.m.startLight || 0;
  for (const type of CONFIG.cores[core].start || [CONFIG.start.unit]) state.units.push(makeUnit(state, type));
  recalc(state);
  rollShop(state);
  return state;
}
