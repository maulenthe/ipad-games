// Kapitel III, map 12 „Eisgang“ (one winter rule): the river is frozen – links and carriers cross the ice freely.
// When wave `map.thaw` is over, the ice breaks. From then on only bridges lead over the water (river rule of map 4,
// sim/map.js riverOn). state.thawed is an optional flag (absent = ice holds), so old saves need no migration.
import { getMap, supplyClear } from './map.js';
import { getNetwork, centerOf } from './network.js';

/** Map of the state (test states without a known map: none). */
function mapOf(state) {
  try { return state.mapId ? getMap(state.mapId) : null; } catch { return null; }
}

/** Wave after which the ice breaks, or null (no thaw on this map, or the ice is already gone). */
export function thawAhead(state) {
  const map = mapOf(state);
  return map?.thaw != null && !state.thawed ? map.thaw : null;
}

/**
 * Links of the network that cross the ice now and break with the thaw: [{ a, b, key, spot }] (cached per netRev).
 * Empty after the thaw or on maps without one.
 */
const memo = new WeakMap();
export function iceLinks(state) {
  if (thawAhead(state) == null) return [];
  const c = memo.get(state);
  if (c && c.rev === state.netRev) return c.list;
  const map = mapOf(state);
  const list = [];
  for (const l of getNetwork(state).links) {
    if (l.locked) continue;
    const a = centerOf(l.a);
    const b = centerOf(l.b);
    if (!supplyClear(map, a.x, a.y, b.x, b.y, { thawed: true })) list.push(l);
  }
  memo.set(state, { rev: state.netRev, list });
  return list;
}

/** Called when a wave is over (waves.js checkWaveEnd): the ice breaks after its wave. Returns true on the break. */
export function noteThaw(state) {
  const at = thawAhead(state);
  if (at == null || state.wave < at) return false;
  const lost = iceLinks(state).length;
  state.thawed = true;
  state.netRev += 1; // the network loses every link over the river
  state.stats.thawLinks = lost; // optional: the toast names it
  return true;
}
