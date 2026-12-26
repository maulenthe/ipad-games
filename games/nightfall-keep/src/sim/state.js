// Pure game state + simulation step. No DOM access in this folder.
import { CONFIG } from '../config.js';
import { seedRng } from '../engine/rng.js';
import { buildPaths } from './map.js';
import { planNight } from './waves.js';
import { approachSteps, stepNight } from './combat.js';
import { openNightReport } from './night-report.js';
import { createCouncil } from './council.js';
import { applyAction, newBuilding } from './actions.js';
import { inspectSite } from './placement.js';

export const SAVE_VERSION = 31; // NK 3.0 started fresh at 21 (see migrate.js)

/** `intro` = the game of the introduction (guide.js): in its first nights the keep cannot fall. */
export function createState(seed = Date.now(), difficulty = 'normal', campaign = 'short', intro = false) {
  if (!Object.hasOwn(CONFIG.difficulty, difficulty)) difficulty = 'normal';
  if (!Object.hasOwn(CONFIG.campaigns, campaign)) campaign = 'short';
  const profile = CONFIG.campaigns[campaign];
  const state = {
    saveVersion: SAVE_VERSION,
    difficulty,
    campaign,
    intro,
    result: null,
    seed,
    rng: seedRng(seed),
    tick: 0,
    time: 0, // total clock seconds watched at 1×
    nightTime: 0, // seconds since the current night began
    phase: 'day', // day | night | won | lost
    night: 1, // the upcoming (or running) night
    gold: CONFIG.economy.startGold + (profile.startingGoldBonus ?? 0),
    council: createCouncil(),
    castle: { hp: CONFIG.castle.hp, maxHp: CONFIG.castle.hp, cd: 0, stage: 0 },
    slots: [], // every building stands on its own free site
    paths: buildPaths(profile.terrain, []),
    troops: [],
    wave: null, // plan of the upcoming/running night, see waves.js
    enemies: [],
    projectiles: [],
    fx: [],
    trails: {}, // trampled grass, see trails.js
    nextId: 1,
    report: null, // summary of the last morning
    castleHistory: [], // completed Endlos nights, before repairs
    stats: { kills: 0, built: 0, lost: 0, goldEarned: 0, troopsLost: 0 },
  };
  state.nightReport = openNightReport(state);
  // The map's starting village is a gift: it costs nothing and does not count as built.
  for (const { type, x, y } of profile.start ?? []) {
    if (CONFIG.buildings[type].settler) { // settlers who live here from the first day
      const { site } = inspectSite(state, type, x, y);
      const id = state.slots.length;
      state.slots.push({ ...site, id, building: newBuilding(state, type) });
      state.slots[id].building.since = null;
      continue;
    }
    state.gold += CONFIG.buildings[type].cost;
    const placed = applyAction(state, { type: 'place', building: type, x, y });
    if (!placed.ok) throw new Error('The starting building does not fit: ' + type);
    state.slots[placed.slot].building.since = null; // the starting village is old: its lanes are worn in
    state.stats.built -= 1;
  }
  state.wave = planNight(state, state.night);
  return state;
}

/** Advance the simulation by dt seconds. Must stay deterministic. Time stands still by day. */
export function step(state, dt) {
  state.tick += 1;
  if (state.phase !== 'night') return;
  state.time += dt;
  state.nightReport.elapsed += dt;
  stepNight(state, dt);
}

/** How much faster the clock may run while nothing happens on screen (the march to the camps). 1 = normal.
 * The loop eases towards it (main.js): the game never jumps between speeds. */
export function timeLapse(state) {
  return state.phase === 'night' ? approachSteps(state) : 1;
}

/** The clock's time-lapse factor `dt` seconds later: it speeds up slowly and slows down fast, so nothing on screen jumps. */
export function easeLapse(lapse, target, dt) {
  const { rise, fall } = CONFIG.nights.approach;
  return lapse + (target - lapse) * Math.min(1, dt / (target > lapse ? rise : fall));
}

/** Run the same ticks a spectator gets at 1×, without waiting between them. */
export function finishBattle(state) {
  const dt = 1 / CONFIG.sim.tickRate;
  let budget = CONFIG.nights.skipSafetySeconds * CONFIG.sim.tickRate;
  while (state.phase === 'night' && budget-- > 0) step(state, dt);
  return state.phase !== 'night';
}
