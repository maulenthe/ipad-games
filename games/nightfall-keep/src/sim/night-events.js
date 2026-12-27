// What the night has to say while it runs (Gegenprobe 2: the last fight was silent): buildings and walls that fall.
import { compassOf } from './map.js';

/** Buildings that fell since the last call: [{ slot, type, level, path, wall, side: compass index }]. `known` (a Set of slot ids)
 * remembers what was reported; settlers' buildings count like any other. Pass a fresh Set at the start of a night to seed it. */
export function newLosses(state, known, seed = false) {
  const out = [];
  for (const slot of state.slots) {
    const b = slot.building;
    if (!b?.ruined || known.has(slot.id)) continue;
    known.add(slot.id);
    if (!seed) out.push({ slot: slot.id, type: b.type, level: b.level, path: b.path ?? null, wall: slot.kind === 'wall', side: compassOf(slot.x, slot.y) });
  }
  return out;
}
