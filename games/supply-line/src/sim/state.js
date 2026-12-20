// Pure game state + simulation step. No DOM access in this folder.
import { CONFIG } from '../config.js';
import { seedRng } from '../engine/rng.js';
import { getMap } from './map.js';
import { makeBuilding } from './buildings.js';
import { refillTokens, stepProduction, dispatch, stepCarriers } from './logistics.js';
import { stepEnemies, stepTowers, stepShells, stepMines, stepPuddles, stepFx } from './combat.js';
import { stepWaves, checkWaveEnd } from './waves.js';
import { newStats } from './stats.js';
import { stepService } from './service.js';
import { level } from './difficulty.js';
import { stepLearn } from './learn.js';
import { applyModifiers, modMul } from './modifiers.js';
import { initReserves } from './reserves.js';
import { stepSabotage } from './sabotage.js';
import { stepSappers } from './sapper.js';
import { poolMagazines } from './bonds.js';
import { stepOrder, endOrder } from './orders.js';

export const SAVE_VERSION = 49;

/**
 * rules (SL-021): 'campaign' = the short map of the campaign (its waves and research, see
 * CONFIG.maps[id].campaign) – every new match in the game. 'classic' = 40 waves and all research:
 * saves from before v0.15 and the long balance tests.
 */
export function createState(seed = Date.now(), mapId = CONFIG.defaultMap, difficulty = CONFIG.difficulty.default, rules = 'classic', modifiers = []) {
  const map = getMap(mapId);
  const lvl = level(difficulty);
  const state = applyModifiers({
    saveVersion: SAVE_VERSION,
    seed,
    rng: seedRng(seed),
    tick: 0,
    time: 0, // simulated seconds
    mapId,
    difficulty: lvl.id, // easy | normal | iron (SL-013)
    rules: rules === 'campaign' ? 'campaign' : 'classic',
    endless: false, // true after "Weiterspielen (Endlos)": waves go on after the victory
    world: { cols: map.cols, rows: map.rows },
    nextId: 1,
    netRev: 0, // bumped whenever buildings change (network cache key)
    gold: lvl.gold,
    lives: lvl.lives,
    fp: 0, // research points
    tech: {}, // researched nodes: { id: true }
    kits: {}, // SLC-022 Scheibe 3: free builds from the start delivery { type | 'switch': count } (sim/front.js)
    milestones: [], // SLC-019: endless bonuses taken (ids of CONFIG.milestones.pool), see sim/milestones.js
    techLevel: {}, // SLC-018: levels of the repeatable research nodes (endless only), see sim/tech.js techLevel
    milestoneOffer: null, // SLC-019: { wave, ids } while the player picks one
    pressure: 1, // Schwerer: enemy HP × of this match, set by the action `pressure` at its start (CONFIG.pressure)
    order: null, // Wellen-Aufträge: the order of the next / running wave, see sim/orders.js
    orderPay: null, // … and the reward of the last met order until `claimOrder` pays it
    learned: {}, // opened learning stages on campaign maps: { id: true } (SL-022)
    challenge: { broken: false, wave: 0 }, // map challenge = third star (src/sim/challenge.js)
    phase: 'build', // build | wave | won | lost (in endless mode the match ends with 'lost')
    wave: 0, // number of the current / last started wave
    countdown: CONFIG.waves.firstBuildSeconds,
    hold: false, // tutorial: the build countdown stops while true
    waveTime: 0,
    waveHp: 1,
    spawnQueue: [],
    lastBonus: 0,
    buildings: [],
    carriers: [],
    locks: [], // SL-050: locked depot links („3-7“), see sim/network.js
    cuts: {}, // SL-052: links a saboteur cut: { „3-7“: seconds left }, see sim/sabotage.js
    ways: {}, // SL-054: stage of every way carriers ran on: { „3-7“: 0 | 1 | 2 }, see sim/ways.js
    convoy: { next: 0, now: 0 }, // Probe Tross: HP change of the next and the running wave, see sim/convoy.js
    reserves: initReserves(mapId), // SL-055: units left per resource field (map 8), null = fields never run dry
    enemies: [],
    shells: [], // mortar shells in flight
    mines: [], // sticky mines on the path
    puddles: [], // burning puddles on the path
    fx: [],
    stats: newStats(),
    modifiers,
  });
  state.countdown *= modMul(state, 'buildTime');
  state.buildings.push(makeBuilding(state, 'hq', map.hq.col, map.hq.row));
  // SL-056 map 9: a second, small HQ at the other end of the map (CONFIG.buildings.hq.outpost).
  const op = CONFIG.maps[mapId]?.outpost;
  if (op) {
    const b = makeBuilding(state, 'hq', op.col, op.row);
    const o = CONFIG.buildings.hq.outpost;
    b.outpost = true;
    b.tokens = o.throughput;
    for (const g in b.store) b.store[g] = o.startStock[g] ?? 0;
    state.buildings.push(b);
  }
  // SL-032: a campaign map may start with research from the earlier maps (campaign.startTech).
  if (state.rules === 'campaign') for (const t of CONFIG.maps[mapId]?.campaign?.startTech ?? []) state.tech[t] = true;
  return state;
}

export function isOver(state) {
  return state.phase === 'won' || state.phase === 'lost';
}

/** Advance the simulation by dt seconds. Must stay deterministic. */
export function step(state, dt) {
  if (isOver(state)) return;
  const was = state.phase;
  state.tick += 1;
  state.time += dt;
  stepLearn(state);
  refillTokens(state, dt);
  stepProduction(state, dt);
  dispatch(state);
  stepCarriers(state, dt);
  stepService(state, dt);
  stepWaves(state, dt);
  stepSabotage(state, dt);
  stepSappers(state, dt); // SL-052 Sappeur (probe)
  stepEnemies(state, dt);
  poolMagazines(state); // SL-053 Verbund: shared magazine
  stepTowers(state, dt);
  stepShells(state, dt);
  stepMines(state, dt);
  stepPuddles(state, dt);
  stepOrder(state);
  checkWaveEnd(state);
  if (was === 'wave' && state.phase !== 'wave') endOrder(state); // Wellen-Aufträge: settle this wave's order, roll the next
  stepFx(state, dt);
}
