// Wave plan: who arrives when. Built once at the start of a wave from the seeded RNG.
import { CONFIG } from '../config.js';
import { random } from '../engine/rng.js';

const made = new Map(); // wave × danger -> row built from the table

/**
 * Row of a wave: { len, mix }. Waves 1–20 come from the table; danger adds elites (level 1) and a second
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
  if (past > 0) {
    for (const t of Object.keys(mix)) mix[t] = Math.ceil(mix[t] * (1 + X.more * past));
    if (past % X.bossEvery === 0) { if (past % (2 * X.bossEvery) === 0) mix.anticore = 1; else mix.ram = 2; }
  }
  if (danger >= 1 && wave >= D.eliteFrom) mix.elite = (mix.elite || 0) + 1;
  if (danger >= 5) { if (mix.ram) mix.ram++; if (mix.anticore) mix.ram = (mix.ram || 0) + 1; }
  const row = { ...base, mix };
  made.set(key, row);
  return row;
}

export function bossOf(wave, danger = 0) { return Object.keys(waveDef(wave, danger).mix).find(t => CONFIG.enemies[t].boss); }

/** Life factor of enemies in a wave. */
export function hpFactor(wave, danger = 0) {
  const n = wave - 1;
  return (1 + CONFIG.hpGrowth * n + CONFIG.hpGrowth2 * n * n) * (danger >= 4 ? 1 + CONFIG.danger.hp : 1);
}

/** Share of the normal drop chance in a wave, so that the wave stays inside its light budget. */
export function dropScale(wave, danger = 0) {
  const def = waveDef(wave, danger), E = CONFIG.enemies;
  let sum = 0;
  for (const t of Object.keys(def.mix)) {
    const d = E[t], kids = d.split ? 2 * E[d.split].light * E[d.split].lightChance : 0;
    if (d.bonus || d.boss) continue; // an elite and a boss always drop their light, on top of the budget
    sum += def.mix[t] * (d.light * d.lightChance + kids);
  }
  const b = CONFIG.economy.budget;
  return Math.min(1, (b.base + b.perWave * wave) / (sum || 1));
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

/** Seconds left in the running wave (whole seconds, as shown). */
export function secondsLeft(state) { return Math.max(0, Math.ceil((state.rt.endTick - state.rt.waveTick) / CONFIG.tickRate)); }

/** List of { tick, type, n } sorted by tick: small groups, evenly spread with a little jitter, heavy kinds later. */
export function planWave(state) {
  const def = waveDef(state.wave, state.danger), ticks = def.len * CONFIG.tickRate * CONFIG.arrive;
  const plan = [];
  for (const type of Object.keys(def.mix)) {
    const E = CONFIG.enemies[type], count = def.mix[type];
    const size = E.boss ? 1 : E.group || (type === 'runner' ? CONFIG.mark.group : 1), groups = Math.ceil(count / size);
    for (let g = 0; g < groups; g++) {
      const n = Math.min(size, count - g * size);
      if (E.boss) { plan.push({ tick: Math.floor(ticks * (0.06 + 0.4 * g)), type, n }); continue; }
      const from = E.late || 0;
      plan.push({ tick: Math.floor((from + (1 - from) * ((g + random(state) * 0.7) / groups)) * ticks), type, n });
    }
  }
  plan.sort((a, b) => a.tick - b.tick);
  return plan;
}
