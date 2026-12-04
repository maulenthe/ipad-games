// SL-052 Netz-Gegner, Probe „Sappeur“ (VISION §0 Säule 2: „Sappeur legt ein Depot lahm“; ART.md E1).
// A sapper walks the path like every enemy. At the first depot whose centre lies within `reach` tiles of the path, it
// stops and drills for `work` seconds; then the depot is jammed for `jam` seconds (b.jam: no throughput, carriers
// that need it wait or take a detour). After that it walks on to the gate.
// Counter: keep depots away from the path (they cover less of it), guard them with a tower, or build a second way
// around them (a ring network) – a jammed depot in the middle of a route is skipped by the detour (logistics.send).
// b.jam is an optional building field (absent = 0): old saves load unchanged, no migration.
import { CONFIG } from '../config.js';
import { getMap, pointOnPath, routeLen } from './map.js';
import { getNetwork, centerOf } from './network.js';

const tmp = { x: 0, y: 0 };

/** Seconds depot b stays jammed (0 = works). */
export function jamLeft(b) {
  return b?.jam > 0 ? b.jam : 0;
}

/** Depots a sapper can jam: online depots of type „depot“ (not the HQ, not the Vorposten, not a cableway). */
function targets(state) {
  return getNetwork(state).depots.filter((d) => d.type === 'depot');
}

/** Nearest depot (not jammed) whose centre lies within `reach` of (x, y), or null. */
export function depotInReach(state, x, y, reach) {
  let best = null;
  let bestD = Infinity;
  for (const d of targets(state)) {
    if (jamLeft(d) > 0) continue;
    const c = centerOf(d);
    const dist = Math.hypot(c.x - x, c.y - y);
    if (dist <= reach && dist < bestD) { best = d; bestD = dist; }
  }
  return best;
}

/**
 * The depot a sapper will jam next (ART.md E1: every net enemy shows its target first): the depot it drills, else the
 * first depot in reach along the rest of its path. Returns { depot, pos } or null.
 */
export function sapTarget(state, e) {
  const S = CONFIG.enemies[e.type]?.sapper;
  if (!S || e.sapDone) return null;
  if (e.sap) {
    const depot = state.buildings.find((b) => b.id === e.sap.id);
    return depot ? { depot, pos: e.pos } : null;
  }
  const map = getMap(state.mapId);
  const end = routeLen(map, e.route);
  for (let d = e.pos; d < end; d += S.scanStep) {
    pointOnPath(map, d, tmp, e.route);
    const depot = depotInReach(state, tmp.x, tmp.y, S.reach);
    if (depot) return { depot, pos: d };
  }
  return null;
}

/** Jam depot b for `secs` seconds (refreshes a running jam). */
export function jamDepot(state, b, secs) {
  b.jam = Math.max(jamLeft(b), secs);
  b.tokens = 0;
  state.stats.jams = (state.stats.jams ?? 0) + 1;
}

/** Simulation step (before stepEnemies): jams wear off, sappers pick a depot, drill and jam it. */
export function stepSappers(state, dt) {
  for (const b of state.buildings) {
    if (!(b.jam > 0)) continue;
    b.jam -= dt; // logistics.refillTokens keeps a jammed depot at 0 tokens
    if (b.jam <= 0) delete b.jam;
  }
  for (const e of state.enemies) {
    if (e.hp <= 0 || e.sapDone) continue;
    const S = CONFIG.enemies[e.type].sapper;
    if (!S) continue;
    if (e.sap) {
      const b = state.buildings.find((x) => x.id === e.sap.id);
      if (!b || jamLeft(b) > 0) { e.sap = null; continue; } // torn down or jammed by another sapper
      e.sap.t += dt;
      if (e.sap.t >= S.work) {
        jamDepot(state, b, S.jam);
        e.sap = null;
        e.sapDone = true;
      }
      continue;
    }
    const b = depotInReach(state, e.x, e.y, S.reach);
    if (b) e.sap = { id: b.id, t: 0 };
  }
}

/**
 * The depot the sappers of the next wave aim at, before the wave starts (same rule as sapTarget, scan from the start
 * of each route). `preview` = wavePreview(…) (sim/waves.js). Returns { depot, count }, { depot: null, count } when they
 * find none, null without sappers.
 */
export function sapThreat(state, preview) {
  let count = 0;
  let depot = null;
  for (const p of preview) {
    if (!CONFIG.enemies[p.type]?.sapper) continue;
    count += p.count;
    for (let r = 0; r < p.byRoute.length && !depot; r++) {
      if (!p.byRoute[r]) continue;
      depot = sapTarget(state, { type: p.type, pos: 0, route: r })?.depot ?? null;
    }
  }
  return count ? { depot, count } : null;
}

/** The jammed depot with the most time left: { depot, left } or null. */
export function worstJam(state) {
  let best = null;
  for (const b of state.buildings) {
    const left = jamLeft(b);
    if (left > 0 && (!best || left > best.left)) best = { depot: b, left };
  }
  return best;
}

/** A jammed depot on the way of building b's supply (its home or a depot of `depots`): { depot, left } or null. */
export function jamOnWay(state, b, depots = []) {
  const net = getNetwork(state);
  let best = null;
  const home = net.depotById.get(net.homeOf.get(b.id));
  for (const d of home ? [home, ...depots] : depots) {
    const left = jamLeft(d);
    if (left > 0 && (!best || left > best.left)) best = { depot: d, left };
  }
  return best;
}
