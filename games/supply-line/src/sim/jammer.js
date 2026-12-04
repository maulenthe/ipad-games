// SL-052 Netz-Gegner, Probe „Störsender“ (VISION §0 Säule 2: „Störsender bremst Träger im Umkreis“; ART.md E1).
// A jammer walks the path like every enemy and does not stop. Every carrier within `range` tiles of a living jammer
// moves at `slow` × its speed (0: a radio hole – the carriers stand still until it moves on or falls).
// Counter: kill it fast (it is weak), or run the ways of the network away from the path – a link that crosses or
// follows the path is where the jammer bites.
// No state of its own: the jammers are the living enemies, a carrier only remembers that it was slowed (k.jm, view and
// statistics, optional field – no migration).
import { CONFIG } from '../config.js';
import { carrierPos } from './logistics.js';
import { getMap, pointOnPath, routeLen } from './map.js';
import { getNetwork, centerOf } from './network.js';
import { segDist } from './sabotage.js';

/**
 * Positions and squared ranges of the living jammers as a flat array [x, y, r², x, y, r², …] (reused buffer), or null
 * without jammers. The buffer is valid until the next call.
 */
const buf = [];
export function jammerSpots(state) {
  buf.length = 0;
  for (const e of state.enemies) {
    if (e.hp <= 0) continue;
    const J = CONFIG.enemies[e.type]?.jammer;
    if (!J) continue;
    buf.push(e.x, e.y, J.range * J.range);
  }
  return buf.length ? buf : null;
}

/** Speed factor for a carrier at (x, y): CONFIG jammer `slow` inside the range of any jammer, else 1. */
export function jamSpeed(spots, x, y) {
  if (!spots) return 1;
  for (let i = 0; i < spots.length; i += 3) {
    const dx = x - spots[i];
    const dy = y - spots[i + 1];
    if (dx * dx + dy * dy <= spots[i + 2]) return CONFIG.enemies.jammer.jammer.slow;
  }
  return 1;
}

/** Count a carrier the first time a jammer slows it (stats.jammed: carriers slowed in this match). */
export function noteJammed(state, k) {
  if (k.jm) return;
  k.jm = true;
  state.stats.jammed = (state.stats.jammed ?? 0) + 1;
}

const holePt = { x: 0, y: 0 };
/**
 * QA 2026-12-04 (Ausgeschöpft W10): the radio hole as the cause of a dry tower. Carriers that stand in the range of a
 * jammer right now and carry to one of `ids` (array of building ids; null = every building).
 * Returns { count, x, y } (x, y = the jammer that holds most of them) or null.
 */
export function radioHole(state, ids = null) {
  const spots = jammerSpots(state);
  if (!spots || !state.carriers.length) return null;
  const hold = new Array(spots.length / 3).fill(0);
  let count = 0;
  for (const k of state.carriers) {
    if (ids && !ids.includes(k.to)) continue;
    carrierPos(k, holePt);
    for (let i = 0; i < spots.length; i += 3) {
      const dx = holePt.x - spots[i];
      const dy = holePt.y - spots[i + 1];
      if (dx * dx + dy * dy <= spots[i + 2]) { hold[i / 3]++; count++; break; }
    }
  }
  if (!count) return null;
  let best = 0;
  for (let j = 1; j < hold.length; j++) if (hold[j] > hold[best]) best = j;
  return { count, x: spots[best * 3], y: spots[best * 3 + 1] };
}

const zonePt = { x: 0, y: 0 };
/**
 * QA-Spaß 2026-12-04 (Probe Störsender, Note 5): before a wave with jammers the player sees which ways lie in the
 * radio hole. The zone = every point within `range` of the path the jammers walk. Returns
 * { count, routes: [route index], links: [link key] } for the wave preview `preview` (wavePreview), or null without
 * jammers. links = open depot links whose way comes within `range` of that path (sorted by distance to the HQ is not
 * needed – the view marks all of them, the alert glides to the first).
 */
export function jamZone(state, preview) {
  let count = 0;
  const routes = [];
  for (const p of preview) {
    if (!CONFIG.enemies[p.type]?.jammer) continue;
    count += p.count;
    for (let r = 0; r < p.byRoute.length; r++) if (p.byRoute[r] && !routes.includes(r)) routes.push(r);
  }
  if (!count) return null;
  const J = CONFIG.enemies.jammer.jammer;
  const map = getMap(state.mapId);
  const links = [];
  for (const l of getNetwork(state).links) {
    if (l.locked) continue;
    const a = centerOf(l.a);
    const b = centerOf(l.b);
    let hit = false;
    for (const r of routes) {
      const end = routeLen(map, r);
      for (let d = 0; d <= end && !hit; d += J.scanStep) {
        pointOnPath(map, d, zonePt, r);
        hit = segDist(zonePt.x, zonePt.y, a, b) <= J.range;
      }
      if (hit) break;
    }
    if (hit) links.push(l.key);
  }
  return { count, routes, links };
}
