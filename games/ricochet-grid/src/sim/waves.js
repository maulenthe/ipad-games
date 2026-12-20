// Wave plan: who arrives when and where. Built once at the start of a wave from the seeded RNG.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';
import { EDGES } from './state.js';

export function waveDef(wave) {
  const table = CONFIG.waveTable;
  return table[Math.min(wave, table.length) - 1];
}

/** Life factor of enemies in a wave. */
export function hpFactor(wave) {
  const n = wave - 1;
  return 1 + CONFIG.hpGrowth * n + CONFIG.hpGrowth2 * n * n;
}

/** Share of the normal drop chance in a wave, so that the wave stays inside its light budget. */
export function dropScale(wave) {
  const def = waveDef(wave), E = CONFIG.enemies;
  let sum = 0;
  for (const t of Object.keys(def.mix)) {
    if (E[t].bonus) continue; // an elite always drops its light, on top of the budget
    const d = E[t], kids = d.split ? 2 * E[d.split].light * E[d.split].lightChance : 0;
    sum += def.mix[t] * (d.light * d.lightChance + kids);
  }
  const b = CONFIG.economy.budget;
  return Math.min(1, (b.base + b.perWave * wave) / sum);
}

/** A point on an edge (0 N, 1 E, 2 S, 3 W) at share t of its length. */
export function edgePoint(edge, t, out) {
  const { w, h } = CONFIG.field;
  if (edge === 0) { out.x = w * t; out.y = 0; } else if (edge === 1) { out.x = w; out.y = h * t; }
  else if (edge === 2) { out.x = w * t; out.y = h; } else { out.x = 0; out.y = h * t; }
  return out;
}

/** List of { tick, type, edge, t } sorted by tick. Swarm enemies arrive in clumps. */
export function planWave(state) {
  const def = waveDef(state.wave);
  const edges = [...def.edges].map(c => EDGES.indexOf(c));
  const ticks = def.win * CONFIG.tickRate;
  const plan = [];
  for (const type of Object.keys(def.mix)) {
    // Wager: more of everything except bosses.
    const count = state.wager && !CONFIG.enemies[type].boss ? Math.ceil(def.mix[type] * (1 + CONFIG.wager.enemies)) : def.mix[type];
    const clump = type === 'swarm' ? CONFIG.swarmClump : 1;
    const groups = Math.ceil(count / clump);
    for (let g = 0; g < groups; g++) {
      // Even spacing with a little jitter: the wave swells steadily, heavy enemies come in the later two thirds.
      const from = CONFIG.enemies[type].late || 0;
      // A boss arrives early; a second one follows in the middle of the wave.
      if (CONFIG.enemies[type].boss) { plan.push({ tick: Math.floor(ticks * (0.08 + 0.45 * g)), type, edge: edges[Math.floor(random(state) * edges.length)], t: 0.25 + 0.5 * random(state), clump: false }); continue; }
      const at = from + (1 - from) * ((g + random(state) * 0.8) / groups);
      const edge = edges[Math.floor(random(state) * edges.length)];
      const t = 0.08 + 0.84 * random(state);
      const n = Math.min(clump, count - g * clump);
      for (let k = 0; k < n; k++) plan.push({ tick: Math.floor(at * ticks) + k * 3, type, edge, t, clump: n > 1 });
    }
  }
  plan.sort((a, b) => a.tick - b.tick);
  return plan;
}
