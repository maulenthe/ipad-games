import { canDevelop } from '../src/sim/development.js';
import { upgradePrice } from '../src/sim/airport.js';
// Shared helpers for simulation tests (not a test file itself).
import { CONFIG } from '../src/config.js';
import { createState, step, isOver } from '../src/sim/state.js';
import { applyAction } from '../src/sim/actions.js';
import { distanceKm } from '../src/sim/geo.js';
import { waitingTotal } from '../src/sim/state.js';
import { capacity } from '../src/sim/demand.js';

export const DT = 1 / CONFIG.sim.tickRate;

/** Run the simulation for `days` game days (or until game over). */
export function runDays(state, days) {
  const n = Math.round((days * CONFIG.time.secondsPerDay) / DT);
  for (let i = 0; i < n && !isOver(state); i++) step(state, DT);
}

export function act(state, action) {
  const r = applyAction(state, action);
  if (!r.ok) throw new Error(`${action.type} fehlgeschlagen: ${r.reason}`);
  return r;
}

/**
 * Scripted bot: opens the given routes with one plane each, then once per day adds a plane
 * to the most crowded route (if `expand`) while keeping a cash reserve.
 */
export function playBot({ routes, days, seed = 1, expand = true, grow = false, premium = false, hubs = false, development = [], reserve = 300_000 }) {
  const s = createState(seed);
  for (const [a, b] of routes) {
    const r = act(s, { type: 'openRoute', a, b });
    act(s, { type: 'addPlane', routeId: r.routeId });
  }
  for (let d = 0; d < days && !isOver(s); d++) {
    runDays(s, 1);
    if (s.over) break;
    const next = development.find(id => !s.development.owned.includes(id));
    if (next && !canDevelop(s, next)) act(s, { type: 'develop', id: next });
    if (!expand) continue;
    if (grow && relieveAirport(s, reserve)) continue;
    if (grow && s.cash > 1_000_000 && connectNewCity(s)) continue;
    // Add a plane to the route whose endpoints are most crowded.
    let worst = null;
    let worstScore = 0;
    for (const r of s.routes) {
      let w = 0;
      for (const id of [r.a, r.b]) for (const b of s.airports[id].waiting) if (b.next === (id === r.a ? r.b : r.a)) w += b.n;
      const perPlane = w / Math.max(1, s.planes.filter((p) => p.route === r.id).length);
      const fill = Math.max(...[r.a, r.b].map((id) => waitingTotal(s.airports[id]) / capacity(id, s)));
      const score = perPlane / 150 + (fill > 0.6 ? fill : 0);
      if (score > worstScore) { worstScore = score; worst = r; }
      // Persistent jam despite planes: raise prices on this route.
      if (premium && fill >= 1 && r.tier !== 'premium') act(s, { type: 'setPriceTier', routeId: r.id, tier: 'premium' });
    }
    const profitable = !s.lastWeek || s.lastWeek.profit > 0;
    if (hubs) maybeHub(s, reserve);
    if (worst && worstScore > 1 && profitable && s.cash > CONFIG.planes.narrow.price + reserve) {
      act(s, { type: 'addPlane', routeId: worst.id });
    }
  }
  return s;
}

/** Growth strategy: link the first unconnected city to its nearest connected neighbour. */
function connectNewCity(s) {
  const connected = new Set(s.routes.flatMap((r) => [r.a, r.b]));
  const fresh = s.unlocked.find((id) => !connected.has(id));
  if (!fresh) return false;
  let best = null;
  for (const id of connected) {
    const d = distanceKm(fresh, id);
    if (!best || d < best.d) best = { id, d };
  }
  if (!best) return false;
  const r = act(s, { type: 'openRoute', a: fresh, b: best.id });
  act(s, { type: 'addPlane', routeId: r.routeId });
  return true;
}

/** Hub strategy: promote the busiest junction (most routes) once affordable. */
function maybeHub(s, reserve) {
  const N = CONFIG.network;
  if (s.cash < N.hubCost + reserve) return;
  const count = new Map();
  for (const r of s.routes) for (const c of [r.a, r.b]) count.set(c, (count.get(c) ?? 0) + 1);
  const best = [...count].filter(([c, n]) => n >= N.hubMinRoutes && !s.hubs.includes(c)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
  if (best) {
    const city = best[0];
    if (!s.airports[city].upgrades.terminal) {
      if (s.cash < reserve + N.hubCost + CONFIG.airports.upgrades.terminal.price) return;
      act(s, { type: 'upgradeAirport', city, kind: 'terminal' });
    }
    act(s, { type: 'makeHub', city });
  }
}

// Invest at the bottleneck before buying another plane.
function relieveAirport(s, reserve) {
  for (const city of s.unlocked) {
    const airport = s.airports[city];
    const ground = s.planes.filter(p => p.route !== null && p.from === city && p.mode === 'ground').length;
    const kind = ground >= CONFIG.airports.baseGates + airport.upgrades.gates ? 'gates'
      : airport.full ? 'terminal' : null;
    if (!kind) continue;
    const cost = upgradePrice(city, airport.upgrades, kind);
    if (cost !== null && s.cash >= cost + reserve) {
      act(s, { type: 'upgradeAirport', kind, city });
      return true;
    }
  }
  return false;
}
