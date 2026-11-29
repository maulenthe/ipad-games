// Wave flow (VISION §3): build phase (countdown, production keeps running) -> wave (spawns)
// -> bonus -> build phase ... -> victory. Calling a wave early pays bonus gold.
import { CONFIG } from '../config.js';
import { spawnEnemy } from './combat.js';
import { recordEarn, recordWave } from './stats.js';
import { getMap } from './map.js';
import { level } from './difficulty.js';

const W = CONFIG.waves;

/** Number of waves needed for victory. */
export function waveCount() {
  return Math.min(W.victoryWave, W.list.length);
}

/**
 * Spec of wave num: { hp, groups }. Waves after the list are endless waves (VISION §3.5): they repeat
 * the groups of the cycle waves, with more enemies in the same time and compound HP growth.
 */
export function waveSpec(num) {
  if (num < 1) return null;
  if (num <= W.list.length) return W.list[num - 1];
  const E = W.endless;
  const k = num - W.list.length;
  const [from, to] = E.cycle;
  const base = W.list[from - 1 + ((k - 1) % (to - from + 1))];
  const more = 1 + E.countGrowth * k;
  return {
    hp: W.list[W.list.length - 1].hp * (1 + E.hpGrowth) ** k,
    groups: base.groups.map(([type, count, interval, delay]) =>
      (CONFIG.enemies[type].boss ? [type, count, interval, delay] : [type, Math.round(count * more), interval / more, delay])),
  };
}

/** Groups of a wave as objects. */
export function waveGroups(num) {
  const spec = waveSpec(num);
  if (!spec) return [];
  return spec.groups.map(([type, count, interval, delay]) => ({ type, count, interval, delay }));
}

/** Route of enemy i of group gi (several routes: the enemies take turns, each group starts on another route). */
export function routeOf(gi, i, routes) {
  return routes > 1 ? (gi + i) % routes : 0;
}

/**
 * Enemy types and counts of a wave in order of first appearance: [{ type, count, byRoute }].
 * byRoute[r] = enemies of that type on route r (same split as startWave).
 */
export function wavePreview(num, routes = 1) {
  const out = [];
  const groups = waveGroups(num);
  const order = groups.map((g, gi) => gi).sort((a, b) => groups[a].delay - groups[b].delay || a - b);
  for (const gi of order) {
    const g = groups[gi];
    let e = out.find((x) => x.type === g.type);
    if (!e) { e = { type: g.type, count: 0, byRoute: new Array(routes).fill(0) }; out.push(e); }
    e.count += g.count;
    for (let i = 0; i < g.count; i++) e.byRoute[routeOf(gi, i, routes)] += 1;
  }
  return out;
}

/** Total kill gold of a wave. */
export function waveValue(num) {
  return waveGroups(num).reduce((n, g) => n + g.count * CONFIG.enemies[g.type].gold, 0);
}

export function waveBonus(num) {
  return W.bonusBase + W.bonusPerWave * num;
}

/** Gold for calling the next wave now (0 outside the build phase). */
export function earlyBonus(state) {
  if (state.phase !== 'build') return 0;
  const value = waveValue(state.wave + 1);
  return Math.floor(value * W.earlyValueShare) + Math.floor(Math.max(0, state.countdown) * W.earlyPerSecond);
}

/**
 * Enemy HP factor of a map for a wave. hpRamp [from, to, max]: 1 up to wave `from`, then it grows
 * linearly to `max` at wave `to` and stays there. Lets a map be hard late without a harder start.
 */
export function mapHpFactor(mapId, num) {
  const ramp = CONFIG.maps[mapId]?.hpRamp;
  if (!ramp) return 1;
  const [from, to, max] = ramp;
  const t = Math.min(1, Math.max(0, (num - from) / (to - from)));
  return 1 + (max - 1) * t;
}

/** Starts the next wave. early = called by the player (pays the early bonus). */
export function startWave(state, early = false) {
  if (state.phase !== 'build') return false;
  const num = state.wave + 1;
  const spec = waveSpec(num);
  if (!spec || (num > waveCount() && !state.endless)) return false;
  const bonus = early ? earlyBonus(state) : 0;
  const queue = [];
  const routes = getMap(state.mapId).routes.length;
  waveGroups(num).forEach((g, gi) => {
    for (let i = 0; i < g.count; i++) queue.push({ t: g.delay + i * g.interval, type: g.type, route: routeOf(gi, i, routes) });
  });
  queue.sort((a, b) => a.t - b.t);
  state.gold += bonus;
  recordEarn(state, bonus);
  state.stats.earlyGold = (state.stats.earlyGold ?? 0) + bonus;
  state.wave = num;
  state.phase = 'wave';
  state.waveTime = 0;
  state.spawnQueue = queue;
  state.waveHp = spec.hp * mapHpFactor(state.mapId, num) * level(state.difficulty).hp;
  state.countdown = 0;
  return bonus;
}

export function stepWaves(state, dt) {
  if (state.phase === 'build') {
    if (!state.hold) state.countdown -= dt;
    if (state.countdown <= 0) startWave(state, false);
    return;
  }
  if (state.phase !== 'wave') return;
  state.waveTime += dt;
  const q = state.spawnQueue;
  let n = 0;
  while (n < q.length && q[n].t <= state.waveTime) { spawnEnemy(state, q[n].type, state.waveHp, 0, q[n].route ?? 0); n++; }
  if (n) q.splice(0, n);
}

/** Called after enemies moved: ends the wave or the game. */
export function checkWaveEnd(state) {
  if (state.lives <= 0) { recordWave(state); state.phase = 'lost'; return; }
  if (state.phase !== 'wave' || state.spawnQueue.length || state.enemies.length) return;
  const bonus = waveBonus(state.wave);
  state.gold += bonus;
  recordEarn(state, bonus);
  state.lastBonus = bonus;
  recordWave(state);
  if (state.wave >= waveCount() && !state.endless) { state.phase = 'won'; return; }
  state.phase = 'build';
  state.countdown = W.buildSeconds;
}

/**
 * "Weiterspielen (Endlos)" after the victory: the match goes on with growing waves until the
 * lives run out. The record then counts the wave reached.
 */
export function continueEndless(state) {
  if (state.phase !== 'won' || state.endless) return false;
  state.endless = true;
  state.phase = 'build';
  state.countdown = W.buildSeconds;
  return true;
}
