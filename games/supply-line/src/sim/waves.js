import { distributeEmergencyReserve, endlessFloor } from './endless.js';
import { milestoneWaveEnd } from './milestones.js';
import { regrowReserves } from './reserves.js';
import { getNetwork } from './network.js';
// Wave flow (VISION §3): build phase (countdown, production keeps running) -> wave (spawns)
// -> bonus -> build phase ... -> victory. Calling a wave early pays bonus gold.
import { CONFIG } from '../config.js';
import { modMul } from './modifiers.js';
import { spawnEnemy, isNetFoe } from './combat.js';
import { recordEarn, recordWave } from './stats.js';
import { getMap } from './map.js';
import { levelHp } from './difficulty.js';
import { talentAdd } from './talents.js';
import { def } from './network.js';
import { takeConvoy } from './convoy.js';
import { noteThaw } from './thaw.js';

const W = CONFIG.waves;

/**
 * Wave plan of a match (SL-021): the map's campaign waves, or null for the classic 40 waves.
 * ctx is a state (or { mapId, rules }). rules 'classic' (saves before v0.15, long balance tests)
 * and a missing ctx use the full skeleton.
 */
export function planOf(ctx) {
  if (!ctx || ctx.rules !== 'campaign') return null;
  return CONFIG.maps[ctx.mapId]?.campaign?.waves ?? null;
}

/** 05.12. (target mode 'net'): true when a wave of this match's plan brings net enemies (saboteur, sapper, jammer). */
export function planHasNetFoes(ctx) {
  const plan = planOf(ctx);
  return !!plan?.some((e) => typeof e === 'object' && e.add?.some(([type]) => isNetFoe(type)));
}

/**
 * QA-Spaß 05.12. (target mode 'net' shows its effect first): the next wave from wave `from` on that brings net enemies,
 * { wave, n } (n = their number in that wave), or null when none come any more.
 */
export function nextNetWave(ctx, from) {
  const plan = planOf(ctx);
  if (!plan) return null;
  for (let w = Math.max(1, from); w <= plan.length; w++) {
    const n = waveGroups(w, ctx).reduce((sum, g) => sum + (isNetFoe(g.type) ? g.count : 0), 0);
    if (n) return { wave: w, n };
  }
  return null;
}

/**
 * Enemy HP factor of a campaign map (1 for classic matches). `num`: the campaign wave – a map may ramp it with
 * campaign.hpRamp [from, to, max] (CEO 05.12.: Kohlental opens ranks and Verbund late, so only its late waves grow).
 */
export function planHp(ctx, num = 0) {
  if (!planOf(ctx)) return 1;
  const c = CONFIG.maps[ctx.mapId].campaign;
  return (c.hp ?? 1) * ramp(c.hpRamp, num);
}

function ramp(r, num) {
  if (!r) return 1;
  const [from, to, max] = r;
  return 1 + (max - 1) * Math.min(1, Math.max(0, (num - from) / (to - from)));
}

/** Number of waves needed for victory. */
export function waveCount(ctx) {
  const plan = planOf(ctx);
  return plan ? plan.length : Math.min(W.victoryWave, W.list.length);
}

/**
 * Skeleton wave behind wave num of a match: { at, add }. After the plan the match goes on with the
 * skeleton waves after the last planned one (endless).
 */
export function planned(num, ctx) {
  const plan = planOf(ctx);
  if (!plan) return { at: num, add: null };
  if (num <= plan.length) {
    const e = plan[num - 1];
    return typeof e === 'number' ? { at: e, add: null } : { at: e.wave, add: e.add ?? null };
  }
  const last = plan[plan.length - 1];
  return { at: (typeof last === 'number' ? last : last.wave) + num - plan.length, add: null };
}

/** Spec of skeleton wave num; after the list come the endless waves of the skeleton. */
function skeletonSpec(num) {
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

/**
 * Spec of wave num of a match: { hp, groups }. Waves after the list are endless waves (VISION §3.5): they repeat
 * the groups of the cycle waves, with more enemies in the same time and compound HP growth.
 */
export function waveSpec(num, ctx) {
  if (num < 1) return null;
  const { at, add } = planned(num, ctx);
  const spec = skeletonSpec(at);
  const out = add ? { hp: spec.hp, groups: [...spec.groups, ...add] } : spec;
  const last = waveCount(ctx);
  return num > last ? endlessFloor(out, num - last, waveSpec(last, ctx)) : out;
}

/** Groups of a wave as objects. */
export function waveGroups(num, ctx) {
  const spec = waveSpec(num, ctx);
  if (!spec) return [];
  return spec.groups.map(([type, count, interval, delay, front]) => ({ type, count, interval, delay, front: front ?? null }));
}

/**
 * Probe „Sturm auf ein Tor“ (QA 08.12.): the storm groups of wave num – a group with a front and at least
 * CONFIG.breach.stormMin enemies. [{ front, type, count }], empty without a storm.
 */
export function waveStorms(num, ctx) {
  const storms = waveGroups(num, ctx).filter((g) => g.front != null && g.count >= CONFIG.breach.stormMin);
  if (!storms.length) return [];
  // count: all enemies of the type at that front, as the preview counts them („Nord 36“)
  const rows = wavePreview(num, getMap(ctx.mapId).routes.length, ctx);
  return storms.map((g) => ({ front: g.front, type: g.type, count: rows.find((x) => x.type === g.type)?.byRoute[g.front] ?? g.count }));
}

/**
 * Route of enemy i of group gi (several routes: the enemies take turns, each group starts on another route).
 * Probe „Sturm auf ein Tor“ (QA-Spaß 08.12.): a group with a front (5th field of the group) takes only that route.
 */
export function routeOf(gi, i, routes, front = null) {
  if (front != null && front < routes) return front;
  return routes > 1 ? (gi + i) % routes : 0;
}

/**
 * Enemy types and counts of a wave in order of first appearance: [{ type, count, byRoute }].
 * byRoute[r] = enemies of that type on route r (same split as startWave).
 */
export function wavePreview(num, routes = 1, ctx) {
  const out = [];
  const groups = waveGroups(num, ctx);
  const order = groups.map((g, gi) => gi).sort((a, b) => groups[a].delay - groups[b].delay || a - b);
  // Luftweg on a map with two fronts (Polarnacht): the air does not split, it leaves at the gate of route 0.
  const hasAir = !!(ctx?.mapId && getMap(ctx.mapId).air);
  for (const gi of order) {
    const g = groups[gi];
    let e = out.find((x) => x.type === g.type);
    if (!e) { e = { type: g.type, count: 0, byRoute: new Array(routes).fill(0) }; out.push(e); }
    e.count += g.count;
    const air = hasAir && CONFIG.enemies[g.type]?.air;
    for (let i = 0; i < g.count; i++) e.byRoute[air ? 0 : routeOf(gi, i, routes, g.front)] += 1;
  }
  return out;
}

/**
 * Spielgefühl 2026-12-01: enemy types of wave num that no earlier wave of this match had (the preview marks
 * them „neu“, the tip names them with a counter this map offers). Returns an array of type ids, wave order.
 */
export function newEnemyTypes(num, ctx) {
  const seen = new Set();
  for (let n = 1; n < num; n++) for (const g of waveGroups(n, ctx)) seen.add(g.type);
  const out = [];
  for (const g of waveGroups(num, ctx)) if (!seen.has(g.type) && !out.includes(g.type)) out.push(g.type);
  return out;
}

/**
 * Ernte 08.12. („Keine Welle ohne Wahl“): enemy types the match has met before that come in far greater numbers –
 * at least CONFIG.preview.surge.ratio × and surge.min more than in any earlier wave. The preview names their danger
 * once in words, like a new type. Returns an array of type ids, wave order (new types are not in it).
 */
export function surgeTypes(num, ctx) {
  const { ratio, min } = CONFIG.preview.surge;
  const most = {};
  for (let n = 1; n < num; n++) {
    const per = {};
    for (const g of waveGroups(n, ctx)) per[g.type] = (per[g.type] ?? 0) + g.count;
    for (const t in per) most[t] = Math.max(most[t] ?? 0, per[t]);
  }
  const now = {};
  for (const g of waveGroups(num, ctx)) now[g.type] = (now[g.type] ?? 0) + g.count;
  return Object.keys(now).filter((t) => most[t] && !CONFIG.enemies[t].boss && now[t] >= most[t] * ratio && now[t] - most[t] >= min);
}

/**
 * Strength of a wave: total enemy HP (shields included) with the wave and map HP factors.
 * The difficulty factor is the same for all waves of a match, so ratios between waves ignore it.
 */
export function waveStrength(num, ctx) {
  const spec = waveSpec(num, ctx);
  if (!spec) return 0;
  const mul = spec.hp * mapHpFactor(ctx?.mapId, planned(num, ctx).at) * planHp(ctx, num);
  return waveGroups(num, ctx).reduce((n, g) => {
    const e = CONFIG.enemies[g.type];
    return n + g.count * (e.hp + (e.shield ?? 0)) * mul;
  }, 0);
}

/** QA: strength of wave num compared to the wave before (1.5 = 50 % more enemy HP), null for wave 1. */
export function strengthRatio(num, ctx) {
  if (num < 2) return null;
  const prev = waveStrength(num - 1, ctx);
  return prev > 0 ? waveStrength(num, ctx) / prev : null;
}

/**
 * QA 2026-12-01: the strength counts HP only, but every enemy needs ammo. Enemy count of wave num and the
 * change to the wave before: { count, diff, ratio } (ratio = count / previous count), null for wave 1.
 */
export function countChange(num, ctx) {
  if (num < 2) return null;
  const n = (k) => waveGroups(k, ctx).reduce((sum, g) => sum + g.count, 0);
  const count = n(num);
  const prev = n(num - 1);
  if (!count || !prev) return null;
  return { count, diff: count - prev, ratio: count / prev };
}

/** Total kill gold of a wave. */
export function waveValue(num, ctx) {
  return waveGroups(num, ctx).reduce((n, g) => n + g.count * CONFIG.enemies[g.type].gold, 0);
}

/** End-of-wave gold; it grows with the skeleton wave, so short maps keep the same curve. */
export function waveBonus(num, ctx) {
  return W.bonusBase + W.bonusPerWave * planned(num, ctx).at;
}

/** Gold for calling the next wave now (0 outside the build phase). */
export function earlyBonus(state) {
  if (state.phase !== 'build') return 0;
  const value = waveValue(state.wave + 1, state);
  return Math.floor(value * W.earlyValueShare) + Math.floor(Math.max(0, state.countdown) * W.earlyPerSecond);
}

/**
 * Enemy HP factor of a map for a wave. hpRamp [from, to, max]: 1 up to wave `from`, then it grows
 * linearly to `max` at wave `to` and stays there. Lets a map be hard late without a harder start.
 */
export function mapHpFactor(mapId, num) {
  return ramp(CONFIG.maps[mapId]?.hpRamp, num);
}

/** Starts the next wave. early = called by the player (pays the early bonus). */
export function startWave(state, early = false) {
  if (state.phase !== 'build') return false;
  const num = state.wave + 1;
  const spec = waveSpec(num, state);
  if (!spec || (num > waveCount(state) && !state.endless)) return false;
  const bonus = early ? earlyBonus(state) : 0;
  const queue = [];
  const map = getMap(state.mapId);
  const routes = map.routes.length;
  waveGroups(num, state).forEach((g, gi) => {
    // Frostsee probe: on a map with an air route (map.airway) flyers and air ships take it, the ground keeps its routes.
    const air = map.air && CONFIG.enemies[g.type]?.air;
    for (let i = 0; i < g.count; i++) queue.push({ t: g.delay + i * g.interval, type: g.type, route: air ? map.airRoute : routeOf(gi, i, routes, g.front) });
  });
  queue.sort((a, b) => a.t - b.t);
  // QA 14.12. (Salzküste W24): the defeat names the gold of the last build phase, not the loot of the lost wave
  // (optional field, old saves fall back to state.gold)
  state.stats.callGold = state.gold;
  state.gold += bonus;
  recordEarn(state, bonus);
  state.stats.earlyGold = (state.stats.earlyGold ?? 0) + bonus;
  state.wave = num;
  state.phase = 'wave';
  state.waveTime = 0;
  state.spawnQueue = queue;
  if (state.endless) {
    const net = getNetwork(state);
    distributeEmergencyReserve(state, (b, hq) => net.homesOf(b).some(id => net.route(hq.id, id)), def);
  }
  // Ersatzmagazin (talent): every tower gets its spare shots for this wave.
  const spare = talentAdd(state, 'shots');
  if (spare) for (const b of state.buildings) if (def(b.type).tower) b.spare = spare;
  state.waveHp = spec.hp * mapHpFactor(state.mapId, planned(num, state).at) * planHp(state, num) * levelHp(state)
    * takeConvoy(state); // Probe Tross: a wagon that got through (or fell) in the wave before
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
  const bonus = Math.round(waveBonus(state.wave, state) * modMul(state, 'waveGold'));
  state.gold += bonus;
  recordEarn(state, bonus);
  state.lastBonus = bonus;
  recordWave(state);
  if (state.wave >= waveCount(state) && !state.endless) { state.phase = 'won'; return; }
  milestoneWaveEnd(state); // SLC-019: lives of the Feldlazarett, the offer after every 10th endless wave
  noteThaw(state); // map 12 „Eisgang“: the ice breaks after its wave
  regrowReserves(state); // Endlos II: finite fields (maps 8 and 14) grow back after every endless wave
  state.phase = 'build';
  state.countdown = W.buildSeconds * modMul(state, 'buildTime');
}

/**
 * "Weiterspielen (Endlos)" after the victory: the match goes on with growing waves until the
 * lives run out. The record then counts the wave reached.
 */
export function continueEndless(state) {
  if (state.phase !== 'won' || state.endless) return false;
  state.endless = true;
  state.phase = 'build';
  state.countdown = W.buildSeconds * modMul(state, 'buildTime');
  return true;
}
