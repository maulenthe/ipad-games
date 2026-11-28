// Pure game state + simulation step. No DOM access in this folder.
import { CONFIG } from '../config.js';
import { seedRng } from '../engine/rng.js';

export const SAVE_VERSION = 1;

export function createState(seed = Date.now()) {
  return {
    saveVersion: SAVE_VERSION,
    seed,
    rng: seedRng(seed),
    tick: 0,
    time: 0, // simulated seconds
    world: { cols: CONFIG.world.cols, rows: CONFIG.world.rows },
    // Placeholder content of the foundation build: tapped tiles get a marker.
    // The game agent replaces this with the real game model in v0.1.
    markers: [],
  };
}

/** Advance the simulation by dt seconds. Must stay deterministic. */
export function step(state, dt) {
  state.tick += 1;
  state.time += dt;
}
