// One fixed time step of a running wave (60 Hz). Pure game logic, no DOM.
import { CONFIG } from '../config.js';
import { emit } from './events.js';
import { placeAtHome } from './state.js';
import { planWave, dropScale } from './waves.js';
import { spawn, moveEnemies } from './enemies.js';
import { moveUnit, unitActs, burn, moveShots } from './units.js';

export { hurt } from './enemies.js';

const CX = CONFIG.field.w / 2, CY = CONFIG.field.h / 2;

export function beginWave(state) {
  const rt = state.rt;
  for (const e of rt.enemies) e.alive = false;
  for (const s of rt.shards) s.alive = false;
  for (const s of rt.shots) s.alive = false;
  for (const w of rt.walls) w.until = 0;
  rt.wallAt = 0;
  rt.alive = 0; rt.top = 0; rt.shardTop = 0; rt.spawnAt = 0; rt.waveTick = 0;
  rt.spawns = planWave(state);
  rt.dropScale = dropScale(state.wave);
  for (const u of state.units) placeAtHome(u);
  state.last = { wave: state.wave, collected: 0, swept: 0, interest: 0, damage: 0 };
  state.phase = 'wave';
  emit('waveStart', CX, CY, state.wave, 0);
}

function endWave(state) {
  const rt = state.rt;
  const eco = CONFIG.economy;
  // Collector IV: the core pulls in everything that is left.
  const full = state.units.some(u => u.type === 'collector' && u.tier === CONFIG.tier.max);
  let left = 0;
  for (let i = 0; i < rt.shardTop; i++) {
    const s = rt.shards[i];
    if (s.alive) { left += s.val; s.alive = false; emit('sweep', s.x, s.y, 0, s.val); }
  }
  for (const s of rt.shots) s.alive = false;
  for (const w of rt.walls) w.until = 0;
  const swept = Math.floor(left * (full ? 1 : eco.sweepShare));
  const interest = Math.min(eco.interestCap, Math.floor((state.light + swept) / eco.interestPer));
  state.light += swept + interest;
  state.last.swept = swept; state.last.left = left; state.last.interest = interest;
  for (const u of state.units) placeAtHome(u);
  emit('waveEnd', CX, CY, state.wave, swept);
  if (state.wave >= CONFIG.waves && !state.demo) { state.phase = 'won'; return; }
  if (!state.demo) state.wave++;
  state.phase = 'shop';
}

/** Advances a running wave by one tick. Does nothing in any other phase. */
export function step(state) {
  if (state.phase !== 'wave') return;
  const rt = state.rt;
  while (rt.spawnAt < rt.spawns.length && rt.spawns[rt.spawnAt].tick <= rt.waveTick) spawn(state, rt.spawns[rt.spawnAt++]);
  for (let i = 0; i < state.units.length; i++) { moveUnit(state, state.units[i], i); unitActs(state, state.units[i], i); }
  moveShots(state);
  burn(state);
  moveEnemies(state);
  rt.waveTick++;
  if (state.core.hp <= 0) { state.phase = 'lost'; emit('lost', CX, CY, state.wave, 0); return; }
  if (rt.spawnAt >= rt.spawns.length && rt.alive === 0) endWave(state);
}
