// SL-053 Türme mit Charakter – Verbund (probe, map 8 „Ausgeschöpft“, VISION §0 point 3, ART.md D5).
// Two towers of the same kind (same chain, same ammo) that touch – also diagonally – form a bond: every partner
// adds CONFIG.bonds.per fire rate, at most CONFIG.bonds.max partners count. The decision: a tight battery fires
// faster but covers less of the path, and it drinks its ammo faster at one spot (more fire = more ammo per minute).
// Derived from the building positions only: no new state, no migration. Maps switch it on with `bonds: true`.
import { CONFIG } from '../config.js';
import { def } from './network.js';

const B = CONFIG.bonds;
const cache = new WeakMap(); // state -> { rev, n, count: Map id -> partners, pairs: [[a, b], …] }

/** True when the map of this match has tower bonds. */
export function bondOn(state) {
  return !!CONFIG.maps[state.mapId]?.bonds;
}

/** Whether two rects (col, row, size) touch or overlap – diagonal corners count. */
function touches(ac, ar, as, bc, br, bs) {
  return ac <= bc + bs && bc <= ac + as && ar <= br + bs && br <= ar + as;
}

/** Whether tower b (or a planned one: { type, col, row }) bonds with tower o. */
function bonds(b, o) {
  if (b === o || b.id === o.id || b.type !== o.type) return false;
  const s = def(b.type).size;
  const so = def(o.type).size;
  return touches(b.col, b.row, s, o.col, o.row, so);
}

function data(state) {
  let c = cache.get(state);
  if (c && c.rev === state.netRev && c.n === state.buildings.length) return c;
  const count = new Map();
  const pairs = [];
  const towers = state.buildings.filter((b) => def(b.type).tower);
  for (let i = 0; i < towers.length; i++) {
    for (let j = i + 1; j < towers.length; j++) {
      const a = towers[i];
      const o = towers[j];
      if (!bonds(a, o)) continue;
      count.set(a.id, (count.get(a.id) ?? 0) + 1);
      count.set(o.id, (count.get(o.id) ?? 0) + 1);
      pairs.push([a, o]);
    }
  }
  c = { rev: state.netRev, n: state.buildings.length, count, pairs };
  cache.set(state, c);
  return c;
}

/** Partners of tower b that count for its bonus (0 … CONFIG.bonds.max; 0 on maps without bonds). */
export function bondCount(state, b) {
  if (!bondOn(state) || !def(b.type).tower) return 0;
  return Math.min(B.max, data(state).count.get(b.id) ?? 0);
}

/** Fire-rate factor of tower b from its bond (1 without partners). */
export function bondMul(state, b) {
  return 1 + B.per * bondCount(state, b);
}

/** Bonus share for a number of partners (e.g. 2 → 0.16), capped at CONFIG.bonds.max. */
export function bondBonus(n) {
  return B.per * Math.min(B.max, n);
}

/** All bonded pairs of towers [[a, b], …] for the brackets on the map (empty on maps without bonds). */
export function bondPairs(state) {
  return bondOn(state) ? data(state).pairs : [];
}

/**
 * Placement preview (ART.md D5 „vorher sichtbar“): the towers a new tower of `type` at (col, row) would bond with,
 * and its own bonus. Null when the map has no bonds or the building is no tower.
 */
export function bondPreview(state, type, col, row) {
  if (!bondOn(state) || !def(type)?.tower) return null;
  const plan = { id: -1, type, col, row };
  const partners = state.buildings.filter((o) => bonds(plan, o));
  return { partners, bonus: bondBonus(partners.length) };
}
