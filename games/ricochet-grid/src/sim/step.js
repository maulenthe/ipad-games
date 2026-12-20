// One fixed time step of a running wave (60 Hz). Pure game logic, no DOM.
import { CONFIG } from '../config.js';
import { emit } from './events.js';
import { placeAtHome, unlocked } from './state.js';
import { planWave, dropScale } from './waves.js';
import { spawn, moveEnemies } from './enemies.js';
import { moveUnit, unitActs, burn, moveShots, coreFires } from './units.js';
import { rollShop } from './shop.js';
import { recalc, interestCap, interestPer } from './mods.js';
import { random } from '../engine/rng.js';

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
  rt.dropScale = dropScale(state.wave, state.danger);
  rt.shield = rt.m.shield || 0; rt.bounces = 0; rt.lightBank = 0; rt.inset = 0; rt.gunCd = 0; rt.jamN = 0; rt.jammed.fill(0); rt.stacks.fill(0);
  rt.focus = CONFIG.focus.max; rt.held = -1; rt.heldFor = 0; rt.pace = 1; rt.clock = 0; rt.pulseCd = 0;
  rt.lightMul = state.wager ? 1 + CONFIG.wager.light + (rt.m.wagerLight || 0) : 1;
  for (const u of state.units) placeAtHome(u);
  state.last = { wave: state.wave, collected: 0, swept: 0, interest: 0, extra: 0, damage: 0, stolen: 0 };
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

/** Three different level-up cards. */
function dealCards(state) {
  const ids = Object.keys(CONFIG.perks);
  state.cards = [];
  while (state.cards.length < CONFIG.level.cards + (state.rt.m.cards || 0)) {
    const id = ids[Math.floor(random(state) * ids.length)];
    if (!state.cards.includes(id)) state.cards.push(id);
  }
}

/** What level-up card `id` changes, as the player reads it: [value now, value after the pick]. */
export function perkGain(state, id) {
  const perk = CONFIG.perks[id], key = Object.keys(perk.fx)[0];
  if (perk.heal) return [state.core.hp, Math.min(state.core.maxHp, state.core.hp + perk.heal)];
  if (perk.cash) return [state.light, state.light + perk.cash];
  const now = key === 'coreHp' ? state.core.maxHp : key === 'interestCap' ? interestCap(state) : state.rt.m[key] || 0;
  return [now, now + perk.fx[key]];
}

/** The player takes level-up card `i`. */
export function pick(state, i) {
  const id = state.cards[i];
  if (state.phase !== 'level' || !id) return false;
  const perk = CONFIG.perks[id];
  state.perks[id] = (state.perks[id] || 0) + 1;
  recalc(state);
  if (perk.heal) state.core.hp = Math.min(state.core.maxHp, state.core.hp + perk.heal);
  if (perk.cash) state.light += perk.cash;
  state.picks--;
  if (state.picks > 0) dealCards(state); else { state.cards = []; toShop(state); }
  return true;
}

function endWave(state) {
  const rt = state.rt, m = rt.m;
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
  const last = state.last, clean = last.damage === 0;
  const swept = Math.floor(left * (full ? 1 : Math.min(1, eco.sweepShare + (m.sweep || 0))) * rt.lightMul);
  // Set "Licht" pays every wave; the bounty pays for a wave without a hit.
  // The insurance pays for a wave with a hit. A module may cost light every wave (never below zero).
  const extra = Math.max(-(state.light + swept), (m.waveLight || 0) + (clean ? m.bounty || 0 : m.insure || 0));
  const interest = Math.min(interestCap(state), Math.floor((state.light + swept) / interestPer(state)));
  state.light += swept + interest + extra;
  last.swept = swept; last.left = left; last.interest = interest; last.extra += extra;
  // Loans take their rate (never more than the player has); the stock moves.
  let paid = 0;
  for (let i = state.loans.length - 1; i >= 0; i--) {
    const pay = Math.min(state.light, CONFIG.loan.pay);
    state.light -= pay; paid += pay;
    if (--state.loans[i] <= 0) {
      state.loans.splice(i, 1);
      state.modules.splice(state.modules.findIndex(x => x.id === 'loan'), 1);
    }
  }
  last.loan = paid;
  for (const mod of state.modules) {
    if (mod.id === 'stock') mod.value = Math.max(1, Math.round(mod.value * (CONFIG.stock.low + random(state) * (CONFIG.stock.high - CONFIG.stock.low))));
  }
  if (clean && m.repair) state.core.hp = Math.min(state.core.maxHp, state.core.hp + m.repair);
  state.wager = false;
  recalc(state);
  emit('waveEnd', CX, CY, state.wave, swept);
  if (state.wave >= CONFIG.waves && !state.demo && !state.endless) { state.phase = 'won'; return; }
  if (state.demo) { state.phase = 'shop'; return; }
  nextWave(state);
}

/** On to the next wave: collected light was experience, every level reached gives one card to pick. */
function nextWave(state) {
  state.wave++;
  // First run: the level-up cards wait for their wave (the light collected until then still counts).
  while (unlocked(state, 'cards') && state.xp >= levelCost(state.level + 1)) { state.xp -= levelCost(state.level + 1); state.level++; state.picks++; }
  if (state.picks > 0) { state.phase = 'level'; dealCards(state); } else toShop(state);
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
  if (rt.focus < CONFIG.focus.max) rt.focus = Math.min(CONFIG.focus.max, rt.focus + CONFIG.focus.perSecond / CONFIG.tickRate);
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
