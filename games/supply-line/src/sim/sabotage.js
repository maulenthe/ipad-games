// SL-052 Netz-Gegner, Probe „Saboteur“ (Gesellschafter 03.12., Phase 1 Punkt 3: „Das Netz ist die Front“).
// A saboteur walks the path like every enemy. At the first depot link that runs within `reach` tiles of the path,
// it stops and works for `work` seconds; then the link is cut for `cut` seconds (state.cuts, like a lock: no goods
// over it, depots behind it may fall out of the network). After that it walks on to the gate.
// Counter: a tower that covers the place where a link crosses the path – the saboteur stands still while it works.
import { CONFIG } from '../config.js';
import { getMap, pointOnPath, routeLen } from './map.js';
import { getNetwork, centerOf } from './network.js';

const tmp = { x: 0, y: 0 };

/** Distance from point (px, py) to the segment a–b (tile units). */
export function segDist(px, py, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const k = len2 > 0 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / len2)) : 0;
  return Math.hypot(px - (a.x + k * dx), py - (a.y + k * dy));
}

/** Seconds a cut link stays cut (0 = not cut). */
export function cutLeft(state, key) {
  return state.cuts?.[key] ?? 0;
}

/** Nearest open link (not locked, not cut) within `reach` of (x, y), or null. */
export function linkInReach(state, x, y, reach) {
  let best = null;
  let bestD = Infinity;
  for (const l of getNetwork(state).links) {
    if (l.locked || l.cut) continue;
    const d = segDist(x, y, centerOf(l.a), centerOf(l.b));
    if (d <= reach && d < bestD) { best = l; bestD = d; }
  }
  return best;
}

/**
 * The link a saboteur will cut next (view: „every net enemy shows its target first“, ART.md E1): the link it works
 * on, else the first open link in reach along the rest of its path. Returns { link, pos } or null.
 */
export function sabotageTarget(state, e) {
  const S = CONFIG.enemies[e.type]?.saboteur;
  if (!S || e.sabDone) return null;
  const net = getNetwork(state);
  if (e.sab) {
    const link = net.links.find((l) => l.key === e.sab.key);
    return link ? { link, pos: e.pos } : null;
  }
  const map = getMap(state.mapId);
  const end = routeLen(map, e.route);
  for (let d = e.pos; d < end; d += S.scanStep) {
    pointOnPath(map, d, tmp, e.route);
    const link = linkInReach(state, tmp.x, tmp.y, S.reach);
    if (link) return { link, pos: d };
  }
  return null;
}

/** Cut the link `key` for `secs` seconds (refreshes a running cut). */
export function cutLink(state, key, secs) {
  state.cuts ??= {};
  const had = state.cuts[key] > 0;
  state.cuts[key] = Math.max(state.cuts[key] ?? 0, secs);
  if (!had) state.netRev += 1;
  state.stats.cuts = (state.stats.cuts ?? 0) + 1;
}

/** Simulation step (before stepEnemies): cuts heal, saboteurs pick a link, work on it and cut it. */
export function stepSabotage(state, dt) {
  const cuts = state.cuts;
  if (cuts) {
    for (const key in cuts) {
      cuts[key] -= dt;
      if (cuts[key] <= 0) { delete cuts[key]; state.netRev += 1; }
    }
  }
  for (const e of state.enemies) {
    if (e.hp <= 0 || e.sabDone) continue;
    const S = CONFIG.enemies[e.type].saboteur;
    if (!S) continue;
    if (e.sab) {
      const link = getNetwork(state).links.find((l) => l.key === e.sab.key);
      if (!link || link.locked || link.cut) { e.sab = null; continue; } // gone, locked or cut by another one
      e.sab.t += dt;
      if (e.sab.t >= S.work) {
        cutLink(state, e.sab.key, S.cut);
        e.sab = null;
        e.sabDone = true;
      }
      continue;
    }
    const link = linkInReach(state, e.x, e.y, S.reach);
    if (link) e.sab = { key: link.key, t: 0 };
  }
}

/**
 * QA-Spaß 04.12. (Probe Saboteur, Note 6): the link the saboteurs of wave `num` will aim at, before the wave starts.
 * A saboteur scans from the start of its route (same rule as sabotageTarget). Returns { link, count } for the first
 * route with saboteurs and a link in reach, { link: null, count } when they find none, null without saboteurs.
 * `preview` = wavePreview(num, routes, state) (sim/waves.js; passed in to keep this module free of the wave plan).
 */
export function sabotageThreat(state, preview) {
  let count = 0;
  let link = null;
  for (const p of preview) {
    if (!CONFIG.enemies[p.type]?.saboteur) continue;
    count += p.count;
    for (let r = 0; r < p.byRoute.length && !link; r++) {
      if (!p.byRoute[r]) continue;
      link = sabotageTarget(state, { type: p.type, pos: 0, route: r })?.link ?? null;
    }
  }
  return count ? { link, count } : null;
}

/** The cut link with the most time left: { link, left } or null (QA-Spaß 04.12.: the alert line shows it). */
export function worstCut(state) {
  if (!state.cuts) return null;
  let best = null;
  for (const l of getNetwork(state).links) {
    const left = state.cuts[l.key] ?? 0;
    if (left > 0 && (!best || left > best.left)) best = { link: l, left };
  }
  return best;
}

/**
 * QA 04.12. (Vorposten W11): the cut link that separates tower (or building) b from a part of the network, as
 * { link, left } or null. A cut is „on its way“ when one end of the link still reaches b's home depot and the other
 * does not – b then pulls only from the smaller part, and the panel names the cut instead of a busy depot.
 */
export function cutOnWay(state, b) {
  if (!state.cuts) return null;
  const net = getNetwork(state);
  const home = net.homeOf.get(b.id);
  if (home == null) return null;
  let best = null;
  for (const l of net.links) {
    const left = state.cuts[l.key] ?? 0;
    if (!(left > 0)) continue;
    if (!net.route(l.a.id, home) === !net.route(l.b.id, home)) continue;
    if (!best || left > best.left) best = { link: l, left };
  }
  return best;
}
