// Lesbarkeit (v0.45.4): a card on the map never covers the enemy path.
// Pure helpers (no DOM): main.js measures the candidate slots of a card on screen,
// asks how much path lies under each one and moves the card to the best slot.
import { TERRAIN } from './sim/map.js';

/**
 * Number of path tiles under a world rectangle { x, y, w, h } (world px, tile size T).
 * Tiles outside the map count as free.
 */
export function pathTilesUnder(map, rect, T) {
  const c0 = Math.max(0, Math.floor(rect.x / T));
  const r0 = Math.max(0, Math.floor(rect.y / T));
  const c1 = Math.min(map.cols - 1, Math.floor((rect.x + rect.w) / T));
  const r1 = Math.min(map.rows - 1, Math.floor((rect.y + rect.h) / T));
  let n = 0;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) if (map.terrain[r * map.cols + c] === TERRAIN.path) n++;
  }
  return n;
}

/**
 * Picks the slot for a card. slots: [{ id, cost }] in order of preference (cost = path tiles under it).
 * The card stays where it is while its slot is free or no other slot is better (no jumping back and forth).
 * Else it takes the first slot with the lowest cost. Returns the slot id, or null without slots.
 */
export function pickSlot(slots, current = null) {
  if (!slots.length) return null;
  let best = slots[0];
  for (const s of slots) if (s.cost < best.cost) best = s;
  const here = slots.find((s) => s.id === current);
  if (here && (here.cost === 0 || here.cost <= best.cost)) return here.id;
  return best.id;
}
