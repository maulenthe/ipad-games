// Pure game state + simulation step. No DOM access in this folder.
import { CONFIG } from '../config.js';
import { seedRng } from '../engine/rng.js';
import { buildMap, buildPaths } from './map.js';
import { planNight } from './waves.js';
import { stepNight } from './combat.js';
import { createCouncil } from './council.js';

export const SAVE_VERSION = 7;

export function createState(seed = Date.now(), difficulty = 'normal') {
  if (!Object.hasOwn(CONFIG.difficulty, difficulty)) difficulty = 'normal';
  const map = buildMap();
  const state = {
    saveVersion: SAVE_VERSION,
    difficulty,
    seed,
    rng: seedRng(seed),
    tick: 0,
    time: 0, // simulated seconds of night time (total)
    nightTime: 0, // seconds since the current night began
    phase: 'day', // day | night | won | lost
    night: 1, // the upcoming (or running) night
    gold: CONFIG.economy.startGold,
    council: createCouncil(),
    castle: { hp: CONFIG.castle.hp, maxHp: CONFIG.castle.hp, cd: 0 },
    regions: map.regions,
    slots: map.slots,
    paths: buildPaths(map.regions, map.slots),
    troops: [],
    wave: null, // plan of the upcoming/running night, see waves.js
    enemies: [],
    projectiles: [],
    strikes: [], // pending fire rain impacts
    fx: [],
    abilities: { fireRain: { cd: 0 } },
    nextId: 1,
    report: null, // summary of the last morning
    stats: { kills: 0, built: 0, lost: 0, goldEarned: 0, conquered: 0, troopsLost: 0 },
  };
  state.wave = planNight(state, state.night);
  return state;
}

/** Advance the simulation by dt seconds. Must stay deterministic. Time stands still by day. */
export function step(state, dt) {
  state.tick += 1;
  if (state.phase !== 'night') return;
  state.time += dt;
  stepNight(state, dt);
}
