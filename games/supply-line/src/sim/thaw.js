// Kapitel III, map 12 „Eisgang“ (one winter rule): the river is frozen – links and carriers cross the ice freely.
// When wave `map.thaw` is over, the ice breaks. From then on only bridges lead over the water (river rule of map 4,
// sim/map.js riverOn). state.thawed is an optional flag (absent = ice holds), so old saves need no migration.
import { CONFIG } from '../config.js';
import { getMap, supplyClear } from './map.js';
import { getNetwork, centerOf, def, networkWithLocks } from './network.js';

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
 * QA-Spaß 08.12. (Eisgang 7/10: „Das Eis sieht vor und nach W7 fast gleich aus“): how far the ice has cracked in the
 * CONFIG.thaw.warn build phases before the thaw – 0 whole, 1 fine cracks, 2 broad cracks (then open water). View only.
 */
export function crackStage(state) {
  const at = thawAhead(state);
  if (at == null) return 0;
  const w = CONFIG.thaw.warn;
  return Math.max(0, Math.min(w, state.wave - (at - w) + 1));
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

/**
 * QA 2026-12-05 (Eisgang W8): buildings the thaw cut off – without a route to the HQ now, with one if the ice still
 * held. A Set of building ids (cached per netRev), empty before the thaw and on other maps.
 */
const strandMemo = new WeakMap();
export function strandedIds(state) {
  const map = mapOf(state);
  if (map?.thaw == null || !state.thawed) return new Set();
  const c = strandMemo.get(state);
  if (c && c.rev === state.netRev && c.n === state.buildings.length) return c.ids;
  const now = getNetwork(state);
  const ice = networkWithLocks({ ...state, thawed: false }, state.locks);
  const ids = new Set();
  for (const b of state.buildings) {
    if (b.type === 'hq' || def(b.type).fixed) continue;
    if (!now.online(b) && ice.online(b)) ids.add(b.id);
  }
  strandMemo.set(state, { rev: state.netRev, n: state.buildings.length, ids });
  return ids;
}
