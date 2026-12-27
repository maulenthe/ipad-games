// What would help: after a lost level, and before a reward is chosen. Pure, no words (texts.js: end.advice, perkNow).
import { CONFIG } from '../config.js';
import { hallOf, levelOf, otherEnd } from './state.js';
import { planePrice } from './actions.js';
import { nextRoute, reachable, waitingFor } from './network.js';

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

/**
 * What a weekend reward would change in the game as it stands, in numbers of the simulation:
 * { code: 'empty', a, b } a route without aircraft · { code: 'busy', a, b, n } the route most travellers wait for ·
 * { code: 'none' } · { code: 'hall', city, n, from, to } the fullest airport · { code: 'ground', plane, from, to } seconds on the ground ·
 * { code: 'cash', total, plane, price, lacks } the till afterwards and the cheapest aircraft of the shop.
 */
export function perkEffect(state, id) {
  const perk = CONFIG.perks[id];
  if (perk.planes) {
    const empty = state.routes.find((r) => !state.planes.some((p) => p.route === r.id));
    if (empty) return { code: 'empty', a: empty.a, b: empty.b };
    let best = null; let most = 0;
    for (const r of state.routes) { const n = waitingFor(state, r); if (n > most) { most = n; best = r; } }
    return best ? { code: 'busy', a: best.a, b: best.b, n: most } : { code: 'none' };
  }
  if (perk.hall) {
    const city = Object.keys(state.cities).reduce((x, y) => (state.cities[y].waiting.length / hallOf(state, y) > state.cities[x].waiting.length / hallOf(state, x) ? y : x));
    return { code: 'hall', city, n: state.cities[city].waiting.length, from: hallOf(state, city), to: hallOf(state, city) + perk.hall };
  }
  if (perk.ground) {
    const count = {};
    for (const p of state.planes) count[p.type] = (count[p.type] ?? 0) + 1;
    const plane = Object.keys(count).reduce((x, y) => (count[y] > count[x] ? y : x));
    const from = CONFIG.planes[plane].ground * state.ground;
    return { code: 'ground', plane, from, to: from * perk.ground };
  }
  const total = state.cash + perk.cash;
  const plane = levelOf(state).shop.reduce((x, y) => (planePrice(state, y) < planePrice(state, x) ? y : x));
  const price = planePrice(state, plane);
  return { code: 'cash', total, plane, price, lacks: Math.max(0, price - total) };
}
