// Shared helpers for simulation tests (not a test file itself).
import { CONFIG } from '../src/config.js';
import { createState, step, isOver } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { waveCount } from '../src/sim/waves.js';

export const DT = 1 / CONFIG.sim.tickRate;

export function run(state, seconds) {
  const n = Math.round(seconds / DT);
  for (let i = 0; i < n && !isOver(state); i++) step(state, DT);
}

/**
 * Scripted bot: works through an ordered build list whenever it has enough gold.
 * Waves start on their own when the build countdown runs out.
 * Returns the final state after `untilWave` waves are over (or the game ended).
 */
export function playBot(orders, { untilWave = waveCount(), seed = 1, maxSeconds = 3600 } = {}) {
  const s = createState(seed);
  let next = 0;
  const maxTicks = Math.round(maxSeconds / DT);
  for (let i = 0; i < maxTicks && !isOver(s); i++) {
    while (next < orders.length) {
      const [building, col, row] = orders[next];
      if (s.gold < CONFIG.buildings[building].cost) break;
      const r = applyAction(s, { type: 'build', building, col, row });
      if (!r.ok) throw new Error(`Bot-Bau fehlgeschlagen: ${building} @${col},${row}: ${r.reason}`);
      next++;
    }
    step(s, DT);
    if (s.phase === 'build' && s.wave >= untilWave) break;
  }
  return s;
}

// Two crossbows covering both lanes next to the HQ, no supply chain at all.
export const PASSIVE = [
  ['crossbow', 9, 5],
  ['crossbow', 8, 10],
];

// A sensible opening: one wood->bolt chain plus the same two towers, then grows.
export const SOLID = [
  ['sawmill', 11, 7],
  ['boltshop', 10, 9],
  ['crossbow', 9, 5],
  ['crossbow', 8, 10],
  ['crossbow', 7, 6],
  ['sawmill', 12, 8],
  ['boltshop', 10, 10],
  ['crossbow', 10, 11],
  ['depot', 7, 11],
  ['crossbow', 5, 11],
  ['crossbow', 12, 6],
  ['sawmill', 11, 8],
  ['boltshop', 6, 9],
  ['crossbow', 8, 13],
  ['depot', 7, 14],
  ['crossbow', 5, 14],
  ['crossbow', 8, 16],
  ['sawmill', 12, 9],
  ['boltshop', 9, 9],
  ['depot', 7, 17],
  ['crossbow', 5, 17],
  ['crossbow', 8, 19],
  ['crossbow', 6, 6],
  ['crossbow', 5, 13],
  ['crossbow', 9, 13],
  ['depot', 10, 14],
  ['crossbow', 10, 13],
  ['depot', 13, 14],
  ['sawmill', 14, 14],
  ['boltshop', 12, 15],
  ['crossbow', 12, 13],
  ['crossbow', 13, 13],
  ['sawmill', 14, 15],
  ['boltshop', 13, 15],
  ['crossbow', 9, 15],
  ['crossbow', 5, 16],
  ['crossbow', 7, 19],
  ['crossbow', 9, 19],
  ['crossbow', 6, 7],
  ['crossbow', 7, 9],
];
