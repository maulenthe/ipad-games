// After a lost level: the one thing that would have helped most. Pure, no words (texts.js: end.advice).
import { levelOf, otherEnd } from './state.js';
import { planePrice } from './actions.js';
import { nextRoute, reachable } from './network.js';

/** { code: 'noWay' | 'parked' | 'rich' | 'thin', city?, n?, plane? } or null for a level that was not lost by an airport. */
export function advise(state) {
  const id = state.over?.city;
  if (!id) return null;
  const { waiting } = state.cities[id];
  const count = (key) => {
    const map = new Map();
    for (const dest of waiting) { const k = key(dest); if (k) map.set(k, (map.get(k) ?? 0) + 1); }
    return [...map].sort((x, y) => y[1] - x[1])[0] ?? null;
  };
  const stranded = waiting.filter((dest) => !reachable(state, id, dest)).length;
  if (stranded * 2 >= waiting.length) {
    const [city, n] = count((dest) => (reachable(state, id, dest) ? null : dest));
    return { code: 'noWay', city, n };
  }
  if (state.planes.some((p) => p.route === null && p.at === null)) return { code: 'parked' };
  const type = levelOf(state).shop?.find((t) => state.cash >= planePrice(state, t));
  if (type) return { code: 'rich', n: state.cash, plane: type };
  const [route] = count((dest) => nextRoute(state, id, dest));
  return { code: 'thin', city: otherEnd(route, id) };
}
