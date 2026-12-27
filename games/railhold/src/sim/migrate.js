// Saves as text. When the state shape changes: raise SAVE_VERSION in state.js, add a step (N-1 -> N) here and a test.
import { CONFIG } from '../config.js';
import { roadGap } from './ground.js';
import { SAVE_VERSION, derive } from './state.js';
import { step } from './step.js';

// v1 (v0.1) had fixed tower sites and no gold. Those games ended with v0.2: the player starts a new one.
const STEPS = {
  2: (s) => { // v0.3: towers next to the road fire faster, the first game is guided and easier
    for (const t of s.towers) t.near = roadGap(t.x, t.y) < CONFIG.reach;
    s.guide = false; s.easy = false;
    return s;
  },
};

export const serialize = (s) => JSON.stringify(s, (k, v) => (k[0] === '_' ? undefined : v));

const num = (...l) => l.every((v) => typeof v === 'number' && Number.isFinite(v));
const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const PHASES = ['intro', 'play', 'reward', 'won', 'lost'];

/** Is this a state the game can run? A save that reads as text may still hold nonsense. */
function sane(s) {
  if (!num(s.t, s.gold, s.gate, s.wave, s.waveAt, s.nextId, s.rng, s.seed, s.freeLines, s.chosen) || s.gold < 0 || s.gate < 0 || s.freeLines < 0) return false;
  if (!PHASES.includes(s.phase) || ![s.depots, s.towers, s.yards, s.lines, s.enemies, s.shells, s.spawns].every(Array.isArray)) return false;
  for (const k of ['valley', 'stats', 'tray', 'bought']) if (!s[k] || typeof s[k] !== 'object') return false;
  if (!num(s.tray.train, s.tray.wagon, s.bought.line, s.bought.train, s.bought.wagon, s.stats.kills, s.stats.earned) || !s.stats.leak || typeof s.stats.leak !== 'object') return false;
  const ids = new Set();
  for (const d of s.depots) { if (!has(CONFIG.depots, d.id) || !has(CONFIG.wares, d.ware) || !num(d.x, d.y)) return false; ids.add(d.id); }
  for (const y of s.yards) { if (!has(CONFIG.yards, y.kind) || y.id !== `y${y.kind}` || !num(y.x, y.y, y.stock, y.grow, y.hp)) return false; ids.add(y.id); }
  for (const t of s.towers) {
    if (typeof t.id !== 'string' || t.id[0] !== 't' || !has(CONFIG.wares, t.ware) || !num(t.x, t.y, t.stock, t.level, t.cool, t.hp, t.paid)) return false;
    if (t.level < 1 || t.level > CONFIG.towers.maxLevel || t.stock < 0) return false;
    ids.add(t.id);
  }
  for (const l of s.lines) {
    if (!num(l.id) || !Array.isArray(l.stops) || l.stops.length < 2 || !Array.isArray(l.trains) || !l.trains.length) return false;
    if (l.stops[0][0] !== 'd' || l.stops.some((id) => !ids.has(id))) return false;
    for (const t of l.trains) if (!num(t.pos, t.dir, t.cargo, t.sacks, t.gold, t.wagons, t.wait, t.stop)) return false;
  }
  for (const e of s.enemies) if (!has(CONFIG.roads, e.road) || !has(CONFIG.enemies, e.kind) || !num(e.d, e.hp, e.max, e.off)) return false;
  for (const p of s.spawns) if (!has(CONFIG.roads, p.road) || !has(CONFIG.enemies, p.kind) || !num(p.t, p.hp)) return false;
  for (const b of s.shells) if (!num(b.x, b.y, b.fx, b.fy, b.at, b.dmg)) return false;
  if (s.plan && (!Array.isArray(s.plan.groups) || !s.plan.groups.length || !num(s.plan.hp) || s.plan.groups.some((g) => !has(CONFIG.roads, g.road) || !num(g.runner, g.swarm, g.brute)))) return false;
  if (s.phase === 'play' && !s.plan && s.wave < CONFIG.waves.count) return false;
  if (s.offer && !(Array.isArray(s.offer) && s.offer.length === 2 && s.offer.every((k) => CONFIG.special.kinds.includes(k)))) return false;
  return s.phase !== 'reward' || !!s.offer;
}

export function deserialize(json) {
  let s = JSON.parse(json);
  if (!s || typeof s !== 'object' || !(s.saveVersion >= 1) || s.saveVersion > SAVE_VERSION) throw new Error('not a save of this game');
  while (s.saveVersion < SAVE_VERSION) {
    if (!STEPS[s.saveVersion]) throw new Error('save of a version that cannot be continued');
    s = STEPS[s.saveVersion](s); s.saveVersion++;
  }
  if (!sane(s)) throw new Error('save holds values the game cannot run');
  // The last proof: two seconds of the game on a copy. A save that breaks the simulation is not loaded.
  const probe = derive(JSON.parse(JSON.stringify(s)));
  for (let i = 0; i < 2 * CONFIG.tickRate; i++) { step(probe); probe._ev.length = 0; }
  if (!sane(probe)) throw new Error('save breaks the game');
  return derive(s);
}
