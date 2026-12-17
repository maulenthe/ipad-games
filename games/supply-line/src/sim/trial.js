// CEO 2026-12-02 (Codex review, QA Kohlental W8): a build advice of the wave preview must make the forecast better.
// Before the preview shows „Baue eine Armbrust näher am Pfad“ (or a factory step first, or an upgrade), it plays the
// next wave on a copy WITH that build. The advice stands only when the copy loses fewer lives than the forecast
// without it. Pure and deterministic (the copy carries the seeded RNG, so both copies meet the same enemies);
// main.js steps the trial job in slices like the forecast, tests run it in one go.
import { CONFIG } from '../config.js';
import { getMap } from './map.js';
import { def, centerOf } from './network.js';
import { applyAction } from './actions.js';
import { checkPlacement } from './buildings.js';
import { checkTowerUpgrade, upgradeValue, tiersOf, towerStats, towerRange, nextTier } from './towers.js';
import { waveGroups } from './waves.js';
import { buildCost } from './talents.js';
import { forecastStart, forecastStep, forecastResult } from './forecast.js';
import { ammoBalance } from './supply.js';

const B = CONFIG.breach;
// SL-042: 'supply' builds only the factories of the ammo fix, 'tesla' one Tesla coil (shield bearers).
const TOWER_STEPS = ['crossbow', 'tower', 'upgrade', 'chain', 'supply', 'tesla'];

/** True for a step of the preview that builds or upgrades a tower (the steps a trial checks). */
export const trialStep = (step) => TOWER_STEPS.includes(step);

/** Sample points of every enemy route (or only route `only`) inside the map: [[x, y], …] every CONFIG.breach.step tiles. */
function routePoints(map, only = null, air = false) {
  const out = [];
  for (const route of air && map.air ? [map.air] : only == null ? map.routes : [map.routes[only]]) {
    const { pts, segLen } = route;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const l = segLen[i - 1];
      for (let s = 0; s < l; s += B.step) {
        const x = x0 + ((x1 - x0) * s) / l;
        const y = y0 + ((y1 - y0) * s) / l;
        if (x >= 0 && y >= 0 && x <= map.cols && y <= map.rows) out.push([x, y]);
      }
    }
  }
  return out;
}

/** Reach circles of the towers that stand now: [{ x, y, r, min }]. */
function reachList(state) {
  const out = [];
  for (const b of state.buildings) {
    if (!def(b.type).tower) continue;
    const t = towerStats(b);
    const c = centerOf(b);
    out.push({ x: c.x, y: c.y, r: towerRange(state, b, t), min: t.minRange ?? 0 });
  }
  return out;
}

const inReach = (t, x, y) => { const d = Math.hypot(t.x - x, t.y - y); return d <= t.r && d >= t.min; };

/**
 * The tile where the preview's advice would put a new tower of `type`: a free tile in the network that reaches the
 * most path, points no tower reaches yet count CONFIG.trial.openWeight times. { col, row } or null.
 * route: only that route counts (a front of Hafenfestung; tests/choice-map.mjs).
 */
export function trialSpot(state, type, route = null) {
  const map = getMap(state.mapId);
  // an air-only tower (flak) covers the flyers' way (map.air), not the road
  const pts = routePoints(map, route, !!def(type).tower.air);
  const now = reachList(state);
  const weight = pts.map(([x, y]) => (now.some((t) => inReach(t, x, y)) ? 1 : CONFIG.trial.openWeight));
  const tw = def(type).tower;
  const r = tw.range;
  const min = tw.minRange ?? 0;
  let best = null;
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      const x = col + 0.5;
      const y = row + 0.5;
      let score = 0;
      for (let i = 0; i < pts.length; i++) if (inReach({ x, y, r, min }, pts[i][0], pts[i][1])) score += weight[i];
      if (score <= (best?.score ?? 0)) continue;
      if (!checkPlacement(state, type, col, row).ok) continue;
      best = { col, row, score };
    }
  }
  return best && { col: best.col, row: best.row };
}

/** A free tile in the network for a factory of `type`, the one closest to the HQ. { col, row } or null. */
function factorySpot(state, type) {
  const map = getMap(state.mapId);
  const hq = state.buildings.find((b) => def(b.type).fixed);
  const c = hq ? centerOf(hq) : { x: map.cols / 2, y: map.rows / 2 };
  let best = null;
  for (let row = 0; row < map.rows; row++) {
    for (let col = 0; col < map.cols; col++) {
      const d = Math.hypot(col + 0.5 - c.x, row + 0.5 - c.y);
      if (best && d >= best.d) continue;
      if (!checkPlacement(state, type, col, row).ok) continue;
      best = { col, row, d };
    }
  }
  return best;
}

/** The tower type of the step 'tower' (crossbow limit of the challenge reached): the cheapest other tower that fits. */
function otherTower(state) {
  const list = Object.keys(CONFIG.buildings).filter((t) => t !== 'crossbow' && CONFIG.buildings[t].tower)
    .sort((a, b) => CONFIG.buildings[a].cost - CONFIG.buildings[b].cost);
  return list.find((t) => trialSpot(state, t)) ?? null;
}

/**
 * The upgrade the step 'upgrade' means: the tower that reaches the most path, its path with the most effect.
 * afford (gold plan): only upgrades the real gold pays, rated by effect per gold.
 */
function bestUpgrade(state, afford = false, mode = 'focus', only = null) {
  const map = getMap(state.mapId);
  const pts = routePoints(map);
  let best = null;
  for (const b of state.buildings) {
    const d = def(b.type);
    if (!d.tower) continue;
    const t = towerStats(b);
    const c = centerOf(b);
    const reach = { x: c.x, y: c.y, r: towerRange(state, b, t), min: t.minRange ?? 0 };
    const score = pts.reduce((n, [x, y]) => n + (inReach(reach, x, y) ? 1 : 0), 0);
    for (const path of only == null ? [0, 1] : [only]) {
      const check = checkTowerUpgrade(state, b, path);
      if (!check.ok && (afford || check.rule !== 'gold')) continue;
      const v = upgradeValue(b.type, tiersOf(b), path);
      if (!v) continue;
      const value = score * (afford ? v.perGold : v.gain);
      if (!(value > 0)) continue;
      // gold plan 'spread': the gold spreads over the towers (lowest tier first); 'focus' takes the most effect per gold.
      // Measured on Kohlental W9–W13: each mode wins some states, so the preview tries both (CONFIG.goldPlan.modes).
      const tier = afford && mode === 'spread' ? tiersOf(b)[0] + tiersOf(b)[1] : 0;
      if (!best || tier < best.tier || (tier === best.tier && value > best.value)) best = { id: b.id, path, value, tier };
    }
  }
  return best;
}

/**
 * Copy of the state with the advised build done, or null when it cannot be done. step: 'crossbow' | 'tower' |
 * 'upgrade' | 'chain' (fix: fixFor of the crossbow – factories first, then the crossbow). The copy may spend any
 * gold (the price stands in the advice); gold plays no part in the wave.
 */
export function trialState(state, step, fix = null) {
  if (!trialStep(step)) return null;
  const s = JSON.parse(JSON.stringify(state));
  const gold = s.gold;
  s.gold = Number.MAX_SAFE_INTEGER / 2;
  const build = (type, spot) => spot && applyAction(s, { type: 'build', building: type, col: spot.col, row: spot.row }).ok;
  let ok;
  if (step === 'upgrade') {
    const up = bestUpgrade(s);
    ok = !!up && applyAction(s, { type: 'upgradeTower', id: up.id, path: up.path }).ok;
  } else if (step === 'supply') {
    ok = !!fix?.types.length;
    fix?.types.forEach((t, i) => { for (let n = 0; n < fix.counts[i] && ok; n++) ok = build(t, factorySpot(s, t)); });
  } else if (step === 'tesla') {
    ok = build('tesla', trialSpot(s, 'tesla'));
  } else {
    ok = true;
    if (step === 'chain' && fix) {
      fix.types.forEach((t, i) => { for (let n = 0; n < fix.counts[i] && ok; n++) ok = build(t, factorySpot(s, t)); });
    }
    const type = step === 'tower' ? otherTower(s) : 'crossbow';
    ok = ok && !!type && build(type, trialSpot(s, type));
  }
  if (!ok) return null;
  s.gold = gold;
  return s;
}

/** Starts the trial job of one step (only the real copy, the demand stays the forecast's), or null. */
export function trialStart(state, step, fix = null) {
  const s = trialState(state, step, fix);
  if (!s) return null;
  const job = forecastStart(s, { realOnly: true });
  return job ? { job, s, step } : null;
}

/** Advances a trial job by at most n ticks; true when it is done. */
export const trialStepJob = (t, n) => forecastStep(t.job, n);

/** Forecast result of a finished trial, or null. */
export const trialResult = (t) => forecastResult(t.s, t.job);

/**
 * Is the forecast with the build better than without? Fewer lost lives, or the match no longer lost.
 * A trial that failed (null) is not better.
 */
export function trialBetter(base, trial) {
  if (!base || !trial) return false;
  if (base.fatal && !trial.fatal) return true;
  return trial.lives < base.lives;
}

/** Runs a trial in one go (tests, tools): the forecast result with the build, or null. */
export function trialRun(state, step, fix = null) {
  const t = trialStart(state, step, fix);
  if (!t) return null;
  while (!trialStepJob(t, 1000));
  return trialResult(t);
}

/**
 * The steps to try, in order: the advised one, then an upgrade as the second choice (a new tower can spread the ammo
 * thinner; an upgrade of a tower at the path can hold more with the same supply).
 */
export function trialSteps(step) {
  if (!trialStep(step)) return [];
  return step === 'upgrade' ? ['upgrade'] : [step, 'upgrade'];
}

/** In one go: the first of trialSteps(step) that makes the forecast better, or null. base: forecast without a build. */
export function checkedStep(state, base, step, fix = null) {
  for (const st of trialSteps(step)) {
    if (trialBetter(base, trialRun(state, st, st === 'chain' ? fix : null))) return st;
  }
  return null;
}

/**
 * SL-042 (QA 2026-12-03, Kupferschlucht W8–9): a wave with too little ammo that costs lives. The preview tries the
 * supply step against one fire step: a Tesla coil when the wave brings shield bearers, else the best upgrade.
 * Returns the fire steps to try, in order.
 */
export function duelFireSteps(state, wave) {
  const shield = waveGroups(wave, state).some((g) => (CONFIG.enemies[g.type]?.shield ?? 0) > 0);
  return shield ? ['tesla', 'upgrade'] : ['upgrade'];
}

/** SL-042: true when the fire step saves more lives than the supply step (and more than no build at all). */
export function duelBetter(base, supply, fire) {
  if (!trialBetter(base, fire)) return false;
  if (!supply) return true;
  if (supply.fatal !== fire.fatal) return supply.fatal;
  return fire.lives < supply.lives;
}

/** SL-042: price of a fire step for the preview: { type, cost } (tesla: the coil, upgrade: the best next tier) or null. */
export function firePrice(state, step) {
  if (step === 'tesla') return { type: 'tesla', cost: buildCost(state, 'tesla') };
  if (step !== 'upgrade') return null;
  const up = bestUpgrade(state);
  const b = up && state.buildings.find((x) => x.id === up.id);
  const next = b && nextTier(b, up.path);
  return next ? { type: b.type, cost: next.cost, name: next.name } : null;
}

/** In one go (tests, bots): the fire step that beats the supply step, or null. fix: the ammo fix (fixAdvice). */
export function duelStep(state, base, fix, wave) {
  const supply = trialRun(state, 'supply', fix);
  for (const st of duelFireSteps(state, wave)) {
    if (duelBetter(base, supply, trialRun(state, st))) return st;
  }
  return null;
}

/**
 * POLISH 1.1 (CEO 03.12., „Welle 10 auf Kohlental ist eine Wand“): measured with the SOLID bot on Kohlental (Normal),
 * 11 crossbows lose 20 ♥ in wave 10 with 274 Gold idle – the same gold in 8 upgrades holds the wave without a loss.
 * No single build shows that. The gold plan spends the idle gold of a copy on upgrades until no upgrade is affordable
 * or CONFIG.goldPlan.maxUps are done. mode 'focus': the most effect per gold at the path first; 'spread': the towers
 * with the lowest tier first.
 * Returns { s, ups: [{ id, path }], cost, towers } (towers: how many towers get an upgrade) or null.
 */
export function goldPlanState(state, mode = 'focus', only = null, needs = null, cap = CONFIG.goldPlan.maxUps) {
  const s = JSON.parse(JSON.stringify(state));
  const gold = s.gold;
  const grow = typeof mode === 'number'; // a number: plan 'grow' with at most that many new crossbows
  const builds = grow ? growBuilds(s, needs, mode) : [];
  const ups = [];
  for (let n = 0; n < cap; n++) { // cap: the first ups of the same plan (the picks are deterministic) – goldPlanTrim
    const up = bestUpgrade(s, true, grow ? 'focus' : mode, only); // only: one path (SL-Lead 12.12., Ausblick aufs Finale)
    if (!up || !applyAction(s, { type: 'upgradeTower', id: up.id, path: up.path }).ok) break;
    ups.push({ id: up.id, path: up.path });
  }
  if (!ups.length && !builds.length) return null;
  return { s, mode, ups, builds, cost: Math.round(gold - s.gold), towers: new Set(ups.map((u) => u.id)).size };
}

/**
 * QA-SOFORT 17.12. (Kohlental W8, Normal: „Niederlage“, 878 Gold, 2 crossbows at their last tier – no gold line): the
 * upgrades were all bought, but 4 more crossbows with a second bolt chain held the wave. Gold plan 'grow' (mode = the
 * most new crossbows, CONFIG.goldPlan.modes) builds crossbows on trialSpot, each with the factories its bolts still need (ammoBalance fix, factories nearest the HQ),
 * while the real gold pays both; the rest goes to upgrades. Returns the types built.
 * needs: ammo per minute the forecast measured with full supply (forecast needs) – the estimate of a tower firing all the
 * time asks for twice the factories. It grows with the estimate as the plan adds crossbows.
 */
function growBuilds(s, needs, max) {
  const good = def('crossbow').tower.ammo;
  const est0 = ammoBalance(s, 'crossbow')?.need || 1;
  const out = [];
  for (let n = 0; n < max; n++) {
    const now = needs?.[good] == null ? null : { [good]: (needs[good] * ammoBalance(s, 'crossbow').need) / est0 };
    const fix = ammoBalance(s, 'crossbow', now)?.fix;
    if (s.gold < buildCost(s, 'crossbow') + (fix?.cost ?? 0)) break;
    const spot = trialSpot(s, 'crossbow');
    if (!spot || !applyAction(s, { type: 'build', building: 'crossbow', col: spot.col, row: spot.row }).ok) break;
    out.push('crossbow');
    fix?.types.forEach((t, i) => {
      for (let k = 0; k < fix.counts[i]; k++) {
        const at = factorySpot(s, t);
        if (at && applyAction(s, { type: 'build', building: t, col: at.col, row: at.row }).ok) out.push(t);
      }
    });
  }
  return out;
}

/** POLISH 1.1: starts the forecast job of the gold plan ({ job, s, plan }), or null without an affordable upgrade. */
export function goldPlanStart(state, mode = 'focus', needs = null, cap) {
  const plan = goldPlanState(state, mode, null, needs, cap);
  if (!plan) return null;
  const job = forecastStart(plan.s, { realOnly: true });
  return job ? { job, s: plan.s, plan } : null;
}

/** POLISH 1.1: in one go (tests): { plan, res } – res is the forecast with the plan – or null. */
export function goldPlanRun(state, mode = 'focus', needs = null, cap) {
  const t = goldPlanStart(state, mode, needs, cap);
  if (!t) return null;
  while (!trialStepJob(t, 1000));
  return { plan: t.plan, res: trialResult(t) };
}

/** POLISH 1.1: is gold plan result b better than a (both { res } or null)? Not lost beats lost, then fewer ♥. */
export function goldPlanBetter(a, b) {
  if (!b?.res) return false;
  if (!a?.res) return true;
  if (a.res.fatal !== b.res.fatal) return a.res.fatal;
  return b.res.lives < a.res.lives;
}

/**
 * QA 17.12. (Kohlental W5: „8 Ausbauten an 2 Türmen (260 Gold) · dann ohne Verlust“ – after 4 upgrades at 1 tower
 * (130 Gold) the forecast already said „✓ hält“): the plan stops where it holds as well as the whole plan. A search over
 * the number of upgrades (the first n of the same plan, builds stay): { mode, lo, hi, g } – g: the smallest plan known to
 * do as well, hi its upgrades. null when there is nothing to trim.
 */
export function goldPlanTrim(g) {
  const n = g?.plan?.ups.length ?? 0;
  const lo = g?.plan?.builds?.length ? 0 : 1;
  return n > lo ? { mode: g.plan.mode, lo, hi: n, g } : null;
}

/** The next number of upgrades to try, or null when the search is done (t.g is the plan). */
export const goldPlanTrimNext = (t) => (t.lo < t.hi ? Math.floor((t.lo + t.hi) / 2) : null);

/** Takes the result of the plan with n upgrades: as good as the whole plan (not lost, no more ♥) → the new upper end. */
export function goldPlanTrimTake(t, n, g) {
  if (g?.res && !goldPlanBetter(g, t.g)) Object.assign(t, { hi: n, g });
  else t.lo = n + 1;
}

/** POLISH 1.1: in one go (tests): the best plan of CONFIG.goldPlan.modes, trimmed to the smallest that does as well, or null. */
export function goldPlanBest(state, needs = null) {
  let best = null;
  for (const m of CONFIG.goldPlan.modes) {
    const g = goldPlanRun(state, m, needs);
    if (goldPlanBetter(best, g)) best = g;
  }
  const t = goldPlanTrim(best);
  for (let n = t && goldPlanTrimNext(t); n != null; n = goldPlanTrimNext(t)) goldPlanTrimTake(t, n, goldPlanRun(state, t.mode, needs, n));
  return t ? t.g : best;
}
