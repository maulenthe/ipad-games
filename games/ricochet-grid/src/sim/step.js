// One fixed time step of a running wave (60 Hz). Pure game logic, no DOM.
import { CONFIG } from '../config.js';
import { emit } from './events.js';
import { placeAtHome } from './state.js';
import { planWave, dropScale } from './waves.js';
import { spawn, moveEnemies } from './enemies.js';
import { moveUnit, unitActs, burn, moveShots, coreFires } from './units.js';
import { rollShop } from './shop.js';
import { recalc, interestCap, interestPer } from './mods.js';

export { hurt } from './enemies.js';

const CX = CONFIG.field.w / 2, CY = CONFIG.field.h / 2;

export function beginWave(state) {
  const rt = state.rt;
  for (const e of rt.enemies) e.alive = false;
  for (const s of rt.shards) s.alive = false;
  for (const s of rt.shots) s.alive = false;
  for (const w of rt.walls) w.until = 0;
  rt.wallAt = 0;
  rt.alive = 0; rt.top = 0; rt.flocks = 0; rt.shardTop = 0; rt.spawnAt = 0; rt.waveTick = 0;
  rt.spawns = planWave(state);
  rt.dropScale = dropScale(state.wave, state.danger);
  rt.shield = rt.m.shield || 0; rt.inset = 0; rt.gunCd = 0; rt.jamN = 0; rt.jammed.fill(0);
  rt.focus = CONFIG.focus.max; rt.held = -1; rt.heldFor = 0; rt.pace = 1; rt.clock = 0; rt.pulseCd = 0;
  for (const u of state.units) placeAtHome(u);
  state.last = { wave: state.wave, collected: 0, swept: 0, interest: 0, extra: 0, damage: 0, stolen: 0, points: 0 };
  state.phase = 'wave';
  emit('waveStart', CX, CY, state.wave, 0);
}

/** Level n costs base + step × n collected light. */
export function levelCost(level) {
  return CONFIG.level.base + CONFIG.level.step * level;
}

/** Opens the workshop: fresh offers, reroll price back to the start. */
export function toShop(state) {
  state.phase = 'shop';
  state.shop.rerolls = 0;
  rollShop(state);
}

function endWave(state) {
  const rt = state.rt, m = rt.m;
  let left = 0;
  for (let i = 0; i < rt.shardTop; i++) {
    const s = rt.shards[i];
    if (s.alive) { left += s.val; s.alive = false; emit('sweep', s.x, s.y, 0, s.val); }
  }
  for (const s of rt.shots) s.alive = false;
  for (const w of rt.walls) w.until = 0;
  const last = state.last;
  // The core pulls in a share of what is left; saved light earns interest; the tree may pay a fixed amount.
  const swept = Math.floor(left * CONFIG.economy.sweepShare);
  const extra = m.waveLight || 0;
  const interest = Math.min(interestCap(state), Math.floor((state.light + swept) / interestPer(state)));
  state.light += swept + interest + extra;
  last.swept = swept; last.interest = interest; last.extra = extra;
  recalc(state);
  emit('waveEnd', CX, CY, state.wave, swept);
  if (state.wave >= CONFIG.waves && !state.demo && !state.endless) { state.phase = 'won'; return; }
  if (state.demo) { state.phase = 'shop'; return; }
  nextWave(state);
}

/** On to the next wave: collected light was experience, every level reached gives one point for the tree. */
function nextWave(state) {
  state.wave++;
  while (state.xp >= levelCost(state.level + 1)) {
    state.xp -= levelCost(state.level + 1); state.level++; state.points++;
    if (state.last) state.last.points++;
  }
  toShop(state);
}

/** After the win: the run goes on without an end (the record counts per core). */
export function goEndless(state) {
  if (state.phase !== 'won') return false;
  state.endless = true;
  nextWave(state);
  return true;
}

/** Advances a running wave by one tick. Does nothing in any other phase. */
export function step(state) {
  if (state.phase !== 'wave') return;
  const rt = state.rt, F = CONFIG.flick;
  // The finger holds a unit: time eases down to a crawl (and back up when it lets go). The sim keeps its fixed
  // step and skips ticks, so slow motion is part of the game logic; the picture blends with `rt.clock`.
  if (rt.held >= 0 && ++rt.heldFor > F.hold * CONFIG.tickRate) rt.held = -1;
  const pace = rt.held >= 0 ? F.slow : 1;
  rt.pace += (pace - rt.pace) * F.ease;
  if (Math.abs(pace - rt.pace) < 0.01) { rt.pace = pace; if (pace === 1) rt.clock = 0; }
  rt.clock += rt.pace;
  if (rt.clock < 1) return;
  rt.clock -= 1;
  if (rt.pulseCd > 0) rt.pulseCd--;
  if (rt.focus < CONFIG.focus.max) rt.focus = Math.min(CONFIG.focus.max, rt.focus + CONFIG.focus.perSecond * (1 + (rt.m.focusRate || 0)) / CONFIG.tickRate);
  while (rt.spawnAt < rt.spawns.length && rt.spawns[rt.spawnAt].tick <= rt.waveTick) spawn(state, rt.spawns[rt.spawnAt++]);
  for (let i = 0; i < state.units.length; i++) { moveUnit(state, state.units[i], i); unitActs(state, state.units[i], i); }
  if (rt.m.coreGun) coreFires(state);
  moveShots(state);
  burn(state);
  moveEnemies(state);
  rt.waveTick++;
  if (state.core.hp <= 0) { state.phase = 'lost'; emit('lost', CX, CY, state.wave, 0); return; }
  if (rt.spawnAt >= rt.spawns.length && rt.alive === 0) endWave(state);
}
