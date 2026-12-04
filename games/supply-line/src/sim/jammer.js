// SL-052 Netz-Gegner, Probe „Störsender“ (VISION §0 Säule 2: „Störsender bremst Träger im Umkreis“; ART.md E1).
// A jammer walks the path like every enemy and does not stop. Every carrier within `range` tiles of a living jammer
// moves at `slow` × its speed (0: a radio hole – the carriers stand still until it moves on or falls).
// Counter: kill it fast (it is weak), or run the ways of the network away from the path – a link that crosses or
// follows the path is where the jammer bites.
// No state of its own: the jammers are the living enemies, a carrier only remembers that it was slowed (k.jm, view and
// statistics, optional field – no migration).
import { CONFIG } from '../config.js';

/**
 * Positions and squared ranges of the living jammers as a flat array [x, y, r², x, y, r², …] (reused buffer), or null
 * without jammers. The buffer is valid until the next call.
 */
const buf = [];
export function jammerSpots(state) {
  buf.length = 0;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const J = CONFIG.enemies[e.type]?.jammer;
    if (!J) continue;
    buf.push(e.x, e.y, J.range * J.range);
  }
  return buf.length ? buf : null;
}

/** Speed factor for a carrier at (x, y): CONFIG jammer `slow` inside the range of any jammer, else 1. */
export function jamSpeed(spots, x, y) {
  if (!spots) return 1;
  for (let i = 0; i < spots.length; i += 3) {
    const dx = x - spots[i];
    const dy = y - spots[i + 1];
    if (dx * dx + dy * dy <= spots[i + 2]) return CONFIG.enemies.jammer.jammer.slow;
  }
  return 1;
}

/** Count a carrier the first time a jammer slows it (stats.jammed: carriers slowed in this match). */
export function noteJammed(state, k) {
  if (k.jm) return;
  k.jm = true;
  state.stats.jammed = (state.stats.jammed ?? 0) + 1;
}
