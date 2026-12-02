// Depot network (VISION §4): which depots are connected to the HQ, which tiles are covered,
// which depot serves a building, and depot-to-depot routes. Derived data, cached per state.netRev.
import { CONFIG } from '../config.js';
import { getMap, supplyClear } from './map.js';
import { talentAdd } from './talents.js';

const cache = new WeakMap();

export function def(type) {
  return CONFIG.buildings[type];
}

export function centerOf(b) {
  const s = def(b.type).size;
  return { x: b.col + s / 2, y: b.row + s / 2 };
}

/** Effective depot stats of a building at its current stage (null if it is not a depot). */
export function depotStats(b) {
  const d = def(b.type);
  if (!d.depot) return null;
  const level = b.level ?? 1;
  return level > 1 ? d.upgrades[level - 2] : d.depot;
}

/** Network radius of depot/HQ b in this match (stage + talent „Weites Netz“), or 0 for other buildings. */
export function netRadius(state, b) {
  const d = depotStats(b);
  return d ? d.radius + talentAdd(state, 'radius') : 0;
}

export function getNetwork(state) {
  let net = cache.get(state);
  if (net && net.rev === state.netRev) return net;
  net = buildNetwork(state);
  cache.set(state, net);
  return net;
}

/**
 * SL-023: network as it would be with one extra building (a placement preview, never stored).
 * `extra` = { id, type, col, row, level }.
 */
export function networkWith(state, extra) {
  return buildNetwork({ buildings: [...state.buildings, extra], netRev: -1, mapId: state.mapId });
}

/** Map of a state for the river rule (test states without a known map: no rule). */
function mapOf(state) {
  return state.mapId && CONFIG.maps[state.mapId] ? getMap(state.mapId) : null;
}

function buildNetwork(state) {
  const map = mapOf(state);
  // SL-032 map 4: a link or a delivery never crosses water (only bridges lead over it).
  const clear = map?.bridgesOnly ? (a, b) => supplyClear(map, a.x, a.y, b.x, b.y) : () => true;
  const all = state.buildings.filter((b) => depotStats(b));
  const nodes = all.map((b) => ({ b, c: centerOf(b), r: netRadius(state, b) }));
  const hqIdx = nodes.findIndex((n) => n.b.type === 'hq');

  // Adjacency: two depots are linked if one lies within the other's radius.
  const adj = nodes.map(() => []);
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const d = Math.hypot(nodes[i].c.x - nodes[j].c.x, nodes[i].c.y - nodes[j].c.y);
      if (d <= Math.max(nodes[i].r, nodes[j].r) + 1e-9 && clear(nodes[i].c, nodes[j].c)) { adj[i].push(j); adj[j].push(i); }
    }
  }
  // Connected component of the HQ.
  const connected = new Array(nodes.length).fill(false);
  if (hqIdx >= 0) {
    const queue = [hqIdx];
    connected[hqIdx] = true;
    while (queue.length) {
      const i = queue.shift();
      for (const j of adj[i]) if (!connected[j]) { connected[j] = true; queue.push(j); }
    }
  }
  const live = nodes.map((n, i) => ({ ...n, i })).filter((n) => connected[n.i]);
  const idxById = new Map(nodes.map((n, i) => [n.b.id, i]));

  /** Nearest connected depot covering the point (tile units), or null. */
  function depotAt(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const n of live) {
      const d = Math.hypot(n.c.x - x, n.c.y - y);
      if (d <= n.r + 1e-9 && d < bestD && clear(n.c, { x, y })) { best = n.b; bestD = d; }
    }
    return best;
  }
  // Covered tiles, computed once per tile on demand (the overlay asks for every tile each frame).
  const cols = map?.cols ?? 0;
  const coverGrid = map ? new Int8Array(cols * map.rows).fill(-1) : null;
  function covered(col, row) {
    if (!coverGrid || col < 0 || row < 0 || col >= cols || row >= map.rows) return depotAt(col + 0.5, row + 0.5) !== null;
    const k = row * cols + col;
    if (coverGrid[k] < 0) coverGrid[k] = depotAt(col + 0.5, row + 0.5) !== null ? 1 : 0;
    return coverGrid[k] === 1;
  }

  const homeOf = new Map();
  for (const b of state.buildings) {
    const c = centerOf(b);
    const home = depotStats(b) && connected[idxById.get(b.id)] ? b : depotAt(c.x, c.y);
    if (home) homeOf.set(b.id, home.id);
  }

  const routeCache = new Map();
  /** Depot ids from depot a to depot b (inclusive) via BFS, or null. */
  function route(aId, bId) {
    const key = `${aId}>${bId}`;
    if (routeCache.has(key)) return routeCache.get(key);
    const a = idxById.get(aId);
    const t = idxById.get(bId);
    let result = null;
    if (a !== undefined && t !== undefined && connected[a] && connected[t]) {
      const prev = new Array(nodes.length).fill(-1);
      prev[a] = a;
      const queue = [a];
      while (queue.length) {
        const i = queue.shift();
        if (i === t) break;
        for (const j of adj[i]) if (prev[j] < 0 && connected[j]) { prev[j] = i; queue.push(j); }
      }
      if (prev[t] >= 0) {
        result = [];
        for (let i = t; ; i = prev[i]) { result.push(nodes[i].b.id); if (i === a) break; }
        result.reverse();
      }
    }
    routeCache.set(key, result);
    return result;
  }

  return {
    rev: state.netRev,
    depots: live.map((n) => n.b),
    depotById: new Map(live.map((n) => [n.b.id, n.b])),
    depotAt,
    covered,
    homeOf,
    online: (b) => homeOf.has(b.id),
    route,
  };
}
