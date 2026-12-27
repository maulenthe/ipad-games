// One fixed time step of a running wave (60 Hz). Pure game logic, no DOM.
import { CONFIG } from '../config.js';
import { emit } from './events.js';
import { placeUnit } from './state.js';
import { planWave, dropScale, waveDef, bossOf } from './waves.js';
import { announce, arrive, moveEnemies, moveBolts } from './enemies.js';
import { moveUnit, unitActs, burn, moveShots, coreFires } from './units.js';
import { moveCore, moveLight, sweepLight } from './core.js';
import { rollShop } from './shop.js';
import { recalc, interestCap, interestPer } from './mods.js';

/** Empties the field. */
function clearField(rt) {
  for (const list of [rt.enemies, rt.shards, rt.shots, rt.bolts, rt.marks]) for (const o of list) o.alive = false;
  for (const w of rt.walls) w.until = 0;
  rt.wallAt = rt.alive = rt.top = rt.shardTop = 0;
}

export function beginWave(state) {
  const rt = state.rt, me = rt.me;
  clearField(rt);
  rt.spawnAt = rt.waveTick = rt.gunCd = rt.inset = 0;
  rt.spawns = planWave(state);
  // The first wave of the guided run lasts longer: its first enemy waits until the finger is learnt, and when all
  // enemies have come there is time to learn light and clock.
  const ease = state.intro && state.wave === 1 ? CONFIG.guide.ease : null;
  if (ease) for (const p of rt.spawns) p.tick += ease.wait * CONFIG.tickRate;
  rt.endTick = (waveDef(state.wave, state.danger).len + (ease ? ease.more : 0)) * CONFIG.tickRate;
  rt.dropScale = dropScale(state.wave, state.danger);
  me.x = me.px = CONFIG.field.w / 2; me.y = me.py = CONFIG.field.h / 2;
  me.vx = me.vy = me.safe = rt.stick.x = rt.stick.y = 0;
  state.core.hp = state.core.maxHp; // every wave starts whole
  state.units.forEach((u, i) => { placeUnit(u, i, state.units.length, me); u.dealt = 0; });
  // What the shop says about this wave: `by` = damage at the core by enemy type · `swept` = light that still lay at
  // the end (part of `collected`) · `boss` = the boss kind of the wave ('' = none), `bosses` came, `down` were beaten.
  const boss = bossOf(state.wave, state.danger) || '';
  state.last = { wave: state.wave, collected: 0, interest: 0, damage: 0, by: {}, swept: 0, boss, bosses: boss ? waveDef(state.wave, state.danger).mix[boss] : 0, down: 0 };
  state.phase = 'wave';
  emit('waveStart', me.x, me.y, state.wave, 0);
}

/** Opens the shop: fresh offers, reroll price back to the start. */
export function toShop(state) {
  state.phase = 'shop';
  state.shop.rerolls = 0;
  rollShop(state);
}

function endWave(state) {
  const rt = state.rt, last = state.last;
  sweepLight(state);
  for (let i = 0; i < rt.top; i++) { const e = rt.enemies[i]; if (e.alive) emit('fade', e.x, e.y, 0, e.r); }
  clearField(rt);
  last.interest = Math.min(interestCap(state), Math.floor(state.light / interestPer(state)));
  state.light += last.interest;
  recalc(state);
  emit('waveEnd', rt.me.x, rt.me.y, state.wave, 0);
  if (state.demo) { state.phase = 'shop'; return; }
  if (state.wave >= CONFIG.waves && !state.endless) { state.phase = 'won'; return; }
  state.wave++;
  toShop(state);
}

/** After the win: the run goes on without an end (the record counts per core). */
export function goEndless(state) {
  if (state.phase !== 'won') return false;
  state.endless = true;
  state.wave++;
  toShop(state);
  return true;
}

/** Advances a running wave by one tick. Does nothing in any other phase. */
export function step(state) {
  if (state.phase !== 'wave') return;
  const rt = state.rt;
  moveCore(state);
  while (rt.spawnAt < rt.spawns.length && rt.spawns[rt.spawnAt].tick <= rt.waveTick) {
    const p = rt.spawns[rt.spawnAt++];
    // The very first sign of the guided run stands long enough to be read about.
    announce(state, p.type, p.n, state.intro && state.wave === 1 && rt.spawnAt === 1 ? CONFIG.guide.ease.cross : undefined);
  }
  arrive(state);
  for (let i = 0; i < state.units.length; i++) { moveUnit(state, state.units[i], i); unitActs(state, state.units[i], i); }
  if (rt.m.coreGun) coreFires(state);
  moveShots(state);
  burn(state);
  moveEnemies(state);
  moveBolts(state);
  moveLight(state);
  rt.waveTick++;
  if (state.core.hp <= 0) { state.phase = 'lost'; emit('lost', rt.me.x, rt.me.y, state.wave, 0); return; }
  if (rt.waveTick >= rt.endTick) endWave(state);
}
