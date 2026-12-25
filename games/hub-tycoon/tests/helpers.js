import { CONFIG } from '../src/config.js';
import { step } from '../src/sim/state.js';

export const DT = 1 / CONFIG.sim.tickRate;
export function run(state, seconds) { for (let i = 0; i < seconds * CONFIG.sim.tickRate; i++) step(state, DT); }
/** No new travellers, so a test sees only what it sets up. */
export function quiet(state) { for (const id in state.cities) { state.cities[id].perMinute = 0; state.cities[id].waiting.length = 0; } return state; }
