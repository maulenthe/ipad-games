// Pure game state + simulation step. No DOM access in this folder.
import { CONFIG } from '../config.js';
import { seedRng } from '../engine/rng.js';
import { getMap } from './map.js';
import { makeBuilding } from './buildings.js';
import { refillTokens, stepProduction, dispatch, stepCarriers } from './logistics.js';
import { stepEnemies, stepTowers, stepShells, stepMines, stepPuddles, stepFx } from './combat.js';
import { stepWaves, checkWaveEnd } from './waves.js';

export const SAVE_VERSION = 9;

export function createState(seed = Date.now(), mapId = 'kohlental') {
  const map = getMap(mapId);
  const state = {
    saveVersion: SAVE_VERSION,
    seed,
    rng: seedRng(seed),
    tick: 0,
    time: 0, // simulated seconds
    mapId,
    world: { cols: map.cols, rows: map.rows },
    nextId: 1,
    netRev: 0, // bumped whenever buildings change (network cache key)
    gold: CONFIG.economy.startGold,
    lives: CONFIG.economy.startLives,
    fp: 0, // research points
    tech: {}, // researched nodes: { id: true }
    phase: 'build', // build | wave | won | lost
    wave: 0, // number of the current / last started wave
    countdown: CONFIG.waves.firstBuildSeconds,
    hold: false, // tutorial: the build countdown stops while true
    waveTime: 0,
    waveHp: 1,
    spawnQueue: [],
    lastBonus: 0,
    buildings: [],
    carriers: [],
    enemies: [],
    shells: [], // mortar shells in flight
    mines: [], // sticky mines on the path
    puddles: [], // burning puddles on the path
    fx: [],
    stats: { kills: 0, leaked: 0, shots: 0, delivered: 0, built: 0, earlyGold: 0 },
  };
  state.buildings.push(makeBuilding(state, 'hq', map.hq.col, map.hq.row));
  return state;
}

export function isOver(state) {
  return state.phase === 'won' || state.phase === 'lost';
}

/** Advance the simulation by dt seconds. Must stay deterministic. */
export function step(state, dt) {
  if (isOver(state)) return;
  state.tick += 1;
  state.time += dt;
  refillTokens(state, dt);
  stepProduction(state, dt);
  dispatch(state);
  stepCarriers(state, dt);
  stepWaves(state, dt);
  stepEnemies(state, dt);
  stepTowers(state, dt);
  stepShells(state, dt);
  stepMines(state, dt);
  stepPuddles(state, dt);
  checkWaveEnd(state);
  stepFx(state, dt);
}
