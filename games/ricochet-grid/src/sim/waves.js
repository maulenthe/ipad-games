// Wave plan: who arrives when and where. Built once at the start of a wave from the seeded RNG.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { EDGES } from './state.js';

const made = new Map(); // wave × danger -> row built from the table

/**
 * Row of a wave: { win, edges, mix }. Waves 1–20 come from the table; danger adds elites (level 1) and a second
 * boss (level 5); endless waves repeat the last rows with more enemies and a boss every fifth wave.
 */
export function waveDef(wave, danger = 0) {
  const table = CONFIG.waveTable, D = CONFIG.danger, X = CONFIG.endless;
  if (wave <= table.length && !danger) return table[wave - 1];
  const key = wave * 8 + danger;
  if (made.has(key)) return made.get(key);
  const past = wave - table.length;
  const base = past > 0 ? table[table.length - 1 - X.rows + ((past - 1) % X.rows)] : table[wave - 1];
  const mix = { ...base.mix };
  let win = base.win;
  if (past > 0) {
    for (const t of Object.keys(mix)) mix[t] = Math.ceil(mix[t] * (1 + X.more * past));
    win = Math.min(X.winMax, win + X.winAdd * past);
    if (past % X.bossEvery === 0) { if (past % (2 * X.bossEvery) === 0) mix.anticore = 1; else mix.ram = 2; }
  }
  if (danger >= 1 && wave >= D.eliteFrom) mix.elite = (mix.elite || 0) + 1;
  if (danger >= 5) { if (mix.ram) mix.ram++; if (mix.anticore) mix.ram = (mix.ram || 0) + 1; }
  const row = { ...base, win, mix };
  made.set(key, row);
  return row;
}

/** Life factor of enemies in a wave. */
export function hpFactor(wave, danger = 0) {
  const n = wave - 1;
  return (1 + CONFIG.hpGrowth * n + CONFIG.hpGrowth2 * n * n) * (1 + CONFIG.tough * n) * (danger >= 4 ? 1 + CONFIG.danger.hp : 1);
}

/** Share of the normal drop chance in a wave, so that the wave stays inside its light budget. */
export function dropScale(wave, danger = 0) {
  const def = waveDef(wave, danger), E = CONFIG.enemies;
  let sum = 0;
  for (const t of Object.keys(def.mix)) {
    if (E[t].bonus) continue; // an elite always drops its light, on top of the budget
    const d = E[t], kids = d.split ? 2 * E[d.split].light * E[d.split].lightChance : 0;
    sum += def.mix[t] * (d.light * d.lightChance + kids);
  }
  const b = CONFIG.economy.budget;
  return Math.min(1, (b.base + b.perWave * wave) / sum);
}

/** Index of the next boss in the spawn plan that arrives within `ticks`, or -1 (the plan is sorted by tick). */
export function bossAhead(state, ticks) {
  const rt = state.rt;
  for (let i = rt.spawnAt; i < rt.spawns.length; i++) {
    const p = rt.spawns[i];
    if (p.tick > rt.waveTick + ticks) return -1;
    if (CONFIG.enemies[p.type].boss) return i;
  }
  return -1;
}

/** A point on an edge (0 N, 1 E, 2 S, 3 W) at share t of its length. */
export function edgePoint(edge, t, out) {
  const { w, h } = CONFIG.field;
  if (edge === 0) { out.x = w * t; out.y = 0; } else if (edge === 1) { out.x = w; out.y = h * t; }
  else if (edge === 2) { out.x = w * t; out.y = h; } else { out.x = 0; out.y = h * t; }
  return out;
}

/** Share of an edge where an enemy enters: off the corners, and on the top edge never under the core number. */
export function entryT(state, edge) {
  const [lo, hi] = CONFIG.entry, u = random(state);
  if (edge !== 0) return lo + (hi - lo) * u;
  const [a, b] = CONFIG.hudGap, left = a - lo, all = left + hi - b;
  return u * all < left ? lo + u * all : b + u * all - left;
}

/** List of { tick, type, edge, t, flock } sorted by tick. A swarm arrives as flocks (one plan row each). */
export function planWave(state) {
  const def = waveDef(state.wave, state.danger);
  const edges = [...def.edges].map(c => EDGES.indexOf(c));
  const ticks = def.win * CONFIG.tickRate;
  const plan = [];
  for (const type of Object.keys(def.mix)) {
    const count = def.mix[type];
    const size = type === 'swarm' ? CONFIG.flock.size : 1;
    const groups = Math.ceil(count / size);
    for (let g = 0; g < groups; g++) {
      const edge = edges[Math.floor(random(state) * edges.length)];
      // A boss arrives early; a second one follows in the middle of the wave.
      if (CONFIG.enemies[type].boss) { plan.push({ tick: Math.floor(ticks * (0.08 + 0.45 * g)), type, edge, t: entryT(state, edge), flock: 0 }); continue; }
      // Even spacing with a little jitter: the wave swells steadily, heavy enemies come in the later two thirds.
      const from = CONFIG.enemies[type].late || 0;
      const at = from + (1 - from) * ((g + random(state) * 0.8) / groups);
      const n = Math.min(size, count - g * size);
      plan.push({ tick: Math.floor(at * ticks), type, edge, t: entryT(state, edge), flock: n > 1 ? n : 0 });
    }
  }
  plan.sort((a, b) => a.tick - b.tick);
  return plan;
}
